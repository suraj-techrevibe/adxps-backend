import httpStatus from "http-status";

import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import { authValidation } from "../validations";
import { UpdateUserPayload } from "../lib/types";
import { UserRoleEnum } from "../lib/enums/userRole.enum";
import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";

async function createUser(payload: authValidation.SignupUserRequest["body"]) {
  if (await userModel.isEmailTaken(payload.email)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already taken");
  }

  if (await userModel.isPhoneTaken(payload.phone)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Phone already taken");
  }

  return await userModel.create(payload);
}

async function getUserByEmail(email: string) {
  return await userModel.findOne({ email });
}

async function getUserById(id: string) {
  return await userModel.findById(id);
}

async function updateUserById(id: string, payload: UpdateUserPayload) {
  const user = await getUserById(id);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  Object.assign(user, payload);
  await user.save();
  return user;
}

async function queryUsers(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  if (filter.search) {
    const searchRegex = new RegExp(filter.search, "i");
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
    ];
    delete filter.search;
  }

  const users = await userModel.paginate(filter, options);
  return users;
}

// Hierarchical user management methods

async function createAgent(
  adminId: string,
  moduleId: string,
  payload: authValidation.SignupUserRequest["body"]
) {
  const admin = await getUserById(adminId);
  if (!admin) {
    throw new ApiError(httpStatus.NOT_FOUND, "Admin not found");
  }

  // Determine agent role based on module
  let agentRole: string;
  switch (moduleId) {
    case "EVENTS":
      agentRole = UserRoleEnum.EVENT_AGENT;
      break;
    case "TRAVEL":
      agentRole = UserRoleEnum.TRAVEL_AGENT;
      break;
    case "CONSULT":
      agentRole = UserRoleEnum.CONSULT_AGENT;
      break;
    case "TAXATION":
      agentRole = UserRoleEnum.TAXATION_AGENT;
      break;
    default:
      throw new ApiError(httpStatus.BAD_REQUEST, "Invalid module ID");
  }

  // Check if email/phone already exists
  if (await userModel.isEmailTaken(payload.email)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already taken");
  }

  if (await userModel.isPhoneTaken(payload.phone)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Phone already taken");
  }

  const agentData = {
    ...payload,
    role: agentRole,
    managedBy: adminId,
    moduleId: moduleId,
    agentStatus: AgentStatusEnum.ACTIVE,
  };

  return await userModel.create(agentData);
}

async function getAgentsByAdmin(adminId: string, moduleId?: string) {
  const filter: any = { managedBy: adminId };
  if (moduleId) {
    filter.moduleId = moduleId;
  }

  const agents = await userModel.paginate(filter, {});
  return agents;
}

async function getAgentsByModule(moduleId: string) {
  const agents = await userModel.paginate(
    { moduleId: moduleId, role: { $regex: "AGENT" } },
    {}
  );
  return agents;
}

async function getManagedUsersByAgent(agentId: string) {
  const users = await userModel.paginate({ agentId: agentId }, {});
  return users;
}

async function assignUserToAgent(userId: string, agentId: string) {
  const user = await getUserById(userId);
  const agent = await getUserById(agentId);

  if (!user || !agent) {
    throw new ApiError(httpStatus.NOT_FOUND, "User or agent not found");
  }

  if (!agent.role.endsWith("_AGENT")) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid agent role");
  }

  // Ensure agent and user are in the same module
  if (user.moduleId && agent.moduleId !== user.moduleId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Agent and user must be in the same module"
    );
  }

  user.agentId = agent._id;
  user.moduleId = agent.moduleId;
  await user.save();

  return user;
}

async function updateAgentStatus(agentId: string, status: string) {
  const agent = await getUserById(agentId);
  if (!agent) {
    throw new ApiError(httpStatus.NOT_FOUND, "Agent not found");
  }

  if (!Object.values(AgentStatusEnum).includes(status as AgentStatusEnum)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid agent status");
  }

  agent.agentStatus = status;
  await agent.save();

  // If agent is terminated, reassign their users to admin
  if (status === AgentStatusEnum.TERMINATED) {
    await userModel.updateMany(
      { agentId: agentId },
      { agentId: agent.managedBy, moduleId: null }
    );
  }

  return agent;
}

async function getHierarchyStats(adminId: string) {
  const admin = await getUserById(adminId);
  if (!admin) {
    throw new ApiError(httpStatus.NOT_FOUND, "Admin not found");
  }

  const stats = {
    totalAgents: 0,
    activeAgents: 0,
    inactiveAgents: 0,
    totalManagedUsers: 0,
    moduleBreakdown: {
      EVENTS: { agents: 0, users: 0 },
      TRAVEL: { agents: 0, users: 0 },
      CONSULT: { agents: 0, users: 0 },
      TAXATION: { agents: 0, users: 0 },
    },
  };

  // Get all agents managed by this admin
  const agents = await userModel.find({ managedBy: adminId });
  stats.totalAgents = agents.length;

  for (const agent of agents) {
    if (agent.agentStatus === AgentStatusEnum.ACTIVE) {
      stats.activeAgents++;
    } else {
      stats.inactiveAgents++;
    }

    // Count managed users for this agent
    const userCount = await userModel.countDocuments({ agentId: agent._id });
    stats.totalManagedUsers += userCount;

    // Update module breakdown
    if (agent.moduleId) {
      stats.moduleBreakdown[agent.moduleId as keyof typeof stats.moduleBreakdown].agents++;
      stats.moduleBreakdown[agent.moduleId as keyof typeof stats.moduleBreakdown].users += userCount;
    }
  }

  return stats;
}

export {
  createUser,
  getUserByEmail,
  getUserById,
  updateUserById,
  queryUsers,
  createAgent,
  getAgentsByAdmin,
  getAgentsByModule,
  getManagedUsersByAgent,
  assignUserToAgent,
  updateAgentStatus,
  getHierarchyStats,
};
