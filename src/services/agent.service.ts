import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import { UserRoleEnum } from "../lib/enums/userRole.enum";
import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";
import { dispatchAuthEmail } from "../queues/queues";
import { generateSecurePassword } from "../utils/password";
import * as otpService from "./otp.service";
import { OtpEnum } from "../lib/enums";
import { config } from "../constants/config";

interface CreateAgentData {
  name: string;
  email: string;
  phone: string;
  moduleId: string;
  agentStatus?: AgentStatusEnum;
  role?: UserRoleEnum;
}

interface GetAgentsByAdminOptions {
  page?: number;
  limit?: number;
  moduleId?: string;
  status?: AgentStatusEnum;
  role?: UserRoleEnum;
}

interface GetManagedUsersByAgentOptions {
  page?: number;
  limit?: number;
}

export class AgentService {
  private generateRandomPassword(): string {
    return generateSecurePassword(12);
  }

  async createAgent(data: CreateAgentData) {
    const role = data.role || `${data.moduleId.split('S')[0]}_AGENT` as UserRoleEnum;

     if (await userModel.isEmailTaken(data.email)) {
      throw new ApiError(400, "Email already taken");
    }

    if (await userModel.isPhoneTaken(data.phone)) {
      throw new ApiError(400, "Phone already taken");
    }

    const agentData = {
      ...data,
      role,
      agentStatus: data.agentStatus || AgentStatusEnum.PENDING,
      isEmailVerified: false,
      // The schema requires a password; it is replaced when the invitation is accepted.
      password: this.generateRandomPassword(),
    };

    const agent = new userModel(agentData);
    const savedAgent = await agent.save();

    const otpDoc = await otpService.generateResetPasswordOtp(savedAgent.id);
    const setPasswordUrl = `${config.clientDomains.auth}/set-password?email=${encodeURIComponent(data.email)}&code=${otpDoc.code}&invite=agent`;

    dispatchAuthEmail("agent-invitation", {
      name: data.name,
      email: data.email,
      module: data.moduleId,
      setPasswordUrl,
    });

    return savedAgent;
  }

  async getAgentsByAdmin(options: GetAgentsByAdminOptions): Promise<any> {
    const { page = 1, limit = 10, moduleId, status } = options;
    
    const query: any = { role: { $regex: "AGENT" } };
    
    if (moduleId) {
      query.moduleId = moduleId;
    }
    
    if (status) {
      query.agentStatus = status;
    }

    const skip = (page - 1) * limit;
    
    const [agents, total] = await Promise.all([
      userModel.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      userModel.countDocuments(query)
    ]);

    return {
      agents,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getAgentsByModule(moduleId: string): Promise<any[]> {
    return await userModel.find({
      moduleId,
      agentStatus: { $ne: AgentStatusEnum.TERMINATED }
    })
    .select('-password')
    .sort({ createdAt: -1 });
  }

  async updateAgentStatus(agentId: string, status: AgentStatusEnum): Promise<any> {
    const agent = await userModel.findById(agentId);
    if (!agent) throw new ApiError(404, "Agent not found");
    if (!agent.role) throw new ApiError(400, "User is not an agent");
    agent.agentStatus = status;
    agent.updatedAt = new Date() as any;
    return await agent.save();
  }

  async getAgentById(agentId: string): Promise<any | null> {
    return await userModel.findById(agentId).select('-password');
  }

  async deleteAgent(agentId: string): Promise<void> {
    const agent = await userModel.findById(agentId);
    if (!agent) throw new ApiError(404, "Agent not found");
    if (!agent.role) throw new ApiError(400, "User is not an agent");
    agent.agentStatus = AgentStatusEnum.TERMINATED;
    agent.updatedAt = new Date() as any;
    await agent.save();
  }

  async getManagedUsersByAgent(agentId: string, options: GetManagedUsersByAgentOptions): Promise<any> {
    const { page = 1, limit = 10 } = options;
    
    const query = { 
      $or: [
        { agentId },
        { moduleAgentId: agentId }
      ]
    };

    const skip = (page - 1) * limit;
    
    const [users, total] = await Promise.all([
      userModel.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      userModel.countDocuments(query)
    ]);

    return {
      data: users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Assign user to agent
   */
  async assignUserToAgent(userId: string, agentId: string): Promise<any> {
    const user = await userModel.findById(userId);
    const agent = await userModel.findById(agentId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (!agent) {
      throw new ApiError(404, "Agent not found");
    }

    if (agent.agentStatus !== AgentStatusEnum.ACTIVE) {
      throw new ApiError(400, "Agent is not active");
    }

    // Assign to appropriate field based on user module
    if (user.moduleId) {
      (user as any).moduleAgentId = agentId;
    } else {
      (user as any).agentId = agentId;
    }

    user.updatedAt = new Date() as any;
    
    return await user.save();
  }

  /**
   * Remove user from agent
   */
  async removeUserFromAgent(userId: string): Promise<any> {
    const user = await userModel.findById(userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    (user as any).agentId = undefined;
    (user as any).moduleAgentId = undefined;
    user.updatedAt = new Date() as any;
    
    return await user.save();
  }

  /**
   * Bulk update agent statuses
   */
  async bulkUpdateAgentStatus(updates: Array<{ agentId: string; status: AgentStatusEnum }>) {
    const results = await Promise.all(
      updates.map(async (update) => {
        return await this.updateAgentStatus(update.agentId, update.status);
      })
    );

    return results;
  }

  /**
   * Bulk assign users to agent
   */
  async bulkAssignUsersToAgent(agentId: string, userIds: string[]) {
    const results = await Promise.all(
      userIds.map(async (userId) => {
        return await this.assignUserToAgent(userId, agentId);
      })
    );

    return results;
  }

  /**
   * Search agents by name or email
   */
  async searchAgents(query: string, moduleId?: string) {
    const searchRegex = new RegExp(query, 'i');
    
    const queryObj: any = {
      role: { $regex: "AGENT" },
      $or: [
        { name: searchRegex },
        { email: searchRegex }
      ]
    };

    if (moduleId) {
      queryObj.moduleId = moduleId;
    }

    return await userModel.find(queryObj)
      .select('-password')
      .sort({ createdAt: -1 });
  }

  /**
   * Get agent performance metrics
   */
  async getAgentPerformance(agentId: string, timeframe: string): Promise<any> {
    // This would typically aggregate booking data for the agent
    // For now, return basic stats
    const userCount = await userModel.countDocuments({
      $or: [
        { agentId },
        { moduleAgentId: agentId }
      ]
    });

    return {
      agentId,
      totalUsersManaged: userCount,
      timeframe,
      lastUpdated: new Date().toISOString()
    };
  }

  async getModuleDistribution(moduleId: string): Promise<any> {
    const stats = await userModel.aggregate([
      {
        $match: {
          role: { $regex: "AGENT" },
          moduleId,
          agentStatus: { $ne: AgentStatusEnum.TERMINATED }
        }
      },
      {
        $group: {
          _id: '$agentStatus',
          count: { $sum: 1 }
        }
      }
    ]);

    const distribution: any = {};
    stats.forEach(stat => {
      distribution[stat._id] = stat.count;
    });

    return distribution;
  }

  /**
   * Get agent activity log
   */
  async getAgentActivityLog(agentId: string, limit: number): Promise<any[]> {
    // This would typically return audit logs for the agent
    // For now, return basic activity info
    return [
      {
        action: 'Agent created',
        timestamp: new Date().toISOString(),
        details: `Agent ${agentId} was created`
      }
    ];
  }

  /**
   * Get hierarchy statistics for agents
   */
  async getHierarchyStats(moduleId?: string): Promise<any> {
    // Get agent statistics
    const agentStats = await userModel.aggregate([
      {
        $match: {
          role: { $regex: "AGENT" },
          agentStatus: { $ne: AgentStatusEnum.TERMINATED },
          ...(moduleId ? { moduleId } : {})
        }
      },
      {
        $group: {
          _id: '$agentStatus',
          count: { $sum: 1 }
        }
      }
    ]);

    console.log("agentStats", agentStats);
    
    // Get user assignment statistics
    const userStats = await userModel.aggregate([
      {
        $match: {
          $or: [
            { agentId: { $exists: true, $ne: null } },
            { moduleAgentId: { $exists: true, $ne: null } }
          ],
          ...(moduleId ? { moduleId } : {})
        }
      },
      {
        $group: {
          _id: null,
          uniqueUsers: { $addToSet: '$email' }
        }
      },
      {
        $project: {
          userCount: { $size: '$uniqueUsers' }
        }
      }
    ]);

    // Module breakdown
    const moduleBreakdown = {
      EVENTS: {
        agents: 0,
        users: 0
      },
      TRAVEL: {
        agents: 0,
        users: 0
      },
      CONSULT: {
        agents: 0,
        users: 0
      },
      TAXATION: {
        agents: 0,
        users: 0
      }
    };

    // Calculate stats for each module
    const modules = ['EVENTS', 'TRAVEL', 'CONSULT', 'TAXATION'];
    
    for (const module of modules) {
      const moduleAgents = await userModel.countDocuments({
        role: { $regex: "AGENT" },
        moduleId: module,
        agentStatus: { $ne: AgentStatusEnum.TERMINATED }
      });

      const moduleUsers = await userModel.countDocuments({
        $or: [
          { agentId: { $exists: true, $ne: null } },
          { moduleAgentId: { $exists: true, $ne: null } }
        ],
        moduleId: module
      });

      moduleBreakdown[module as keyof typeof moduleBreakdown] = {
        agents: moduleAgents,
        users: moduleUsers
      };
    }

    const activeAgents = agentStats.find(stat => stat._id === AgentStatusEnum.ACTIVE)?.count || 0;
    const inactiveAgents = agentStats.find(stat => stat._id === AgentStatusEnum.INACTIVE)?.count || 0;
    const pendingAgents = agentStats.find(stat => stat._id === AgentStatusEnum.PENDING)?.count || 0;

    const stats = {
      totalAgents: agentStats.reduce((sum, stat) => sum + stat.count, 0),
      activeAgents,
      inactiveAgents,
      pendingAgents,
      moduleBreakdown,
      lastUpdated: new Date().toISOString()
    };

    return stats;
  }
}

// Export singleton instance
export const agentService = new AgentService();
