import { userService } from "../services";
import { Request, Response } from "express";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { agentService } from "../services/agent.service";
import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";

export const createAgent = catchAsync(async (req: Request, res: Response) => {
  const { name, email, phone, moduleId, agentStatus = AgentStatusEnum.PENDING } = req.body;
  const existingUser = await userService.getUserByEmail?.(email);
  if (existingUser) throw new ApiError(400, "User with this email already exists");
  const agent = await agentService.createAgent({ name, email, phone, moduleId, agentStatus });

  res.status(201).json({
    success: true,
    data: agent,
    message: "Agent invitation sent successfully",
  });
});

export const getAgentsByAdmin = catchAsync(async (req: Request, res: Response) => {
  const { moduleId, status, page = 1, limit = 10 } = req.query;
  
  const options: any = {
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    moduleId: moduleId as string,
    status: status as AgentStatusEnum,
  };

  const result = await agentService.getAgentsByAdmin(options);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getAgentsByModule = catchAsync(async (req: Request, res: Response) => {
  const { moduleId } = req.params;

  const agents = await agentService.getAgentsByModule(moduleId as string);

  res.status(200).json({
    success: true,
    data: agents,
  });
});

export const updateAgentStatus = catchAsync(async (req: Request, res: Response) => {
  const { agentId } = req.params;
  const { status } = req.body;

  if (!Object.values(AgentStatusEnum).includes(status)) {
    throw new ApiError(400, "Invalid agent status");
  }

  const agent = await agentService.updateAgentStatus(agentId as string, status);

  res.status(200).json({
    success: true,
    data: agent,
    message: "Agent status updated successfully",
  });
});

export const getAgentById = catchAsync(async (req: Request, res: Response) => {
  const { agentId } = req.params;
  const agent = await agentService.getAgentById(agentId as string);
  if (!agent) throw new ApiError(404, "Agent not found");

  res.status(200).json({
    success: true,
    data: agent,
  });
});

export const deleteAgent = catchAsync(async (req: Request, res: Response) => {
  const { agentId } = req.params;

  await agentService.deleteAgent(agentId as string);

  res.status(200).json({
    success: true,
    message: "Agent deleted successfully",
  });
});

export const getManagedUsersByAgent = catchAsync(async (req: Request, res: Response) => {
  const { agentId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const options = {
    page: parseInt(page as string),
    limit: parseInt(limit as string),
  };

  const result = await agentService.getManagedUsersByAgent(agentId as string, options);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const assignUserToAgent = catchAsync(async (req: Request, res: Response) => {
  const { userId, agentId, userIds } = req.body;

  // Support both single user assignment and bulk assignment
  let result;
  
  if (userIds && Array.isArray(userIds)) {
    // Bulk assignment
    result = await agentService.bulkAssignUsersToAgent(agentId, userIds);
  } else if (userId) {
    // Single user assignment
    result = await agentService.assignUserToAgent(userId, agentId);
  } else {
    throw new ApiError(400, "Either userId or userIds is required");
  }

  res.status(200).json({
    success: true,
    data: result,
    message: "User(s) assigned to agent successfully",
  });
});

export const removeUserFromAgent = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.params;

  const user = await agentService.removeUserFromAgent(userId as string);

  res.status(200).json({
    success: true,
    data: user,
    message: "User removed from agent successfully",
  });
});

export const bulkUpdateAgentStatus = catchAsync(async (req: Request, res: Response) => {
  const { updates } = req.body;

  if (!Array.isArray(updates) || updates.length === 0) {
    throw new ApiError(400, "Updates array is required");
  }

  const results = await Promise.all(
    updates.map(async (update) => {
      if (!Object.values(AgentStatusEnum).includes(update.status)) {
        throw new ApiError(400, `Invalid status for agent ${update.agentId}`);
      }
      
      return await agentService.updateAgentStatus(update.agentId, update.status);
    })
  );

  res.status(200).json({
    success: true,
    data: results,
    message: "Agent statuses updated successfully",
  });
});

export const bulkAssignUsersToAgent = catchAsync(async (req: Request, res: Response) => {
  const { agentId, userIds } = req.body;

  if (!Array.isArray(userIds) || userIds.length === 0) {
    throw new ApiError(400, "User IDs array is required");
  }

  const results = await Promise.all(
    userIds.map(async (userId) => {
      return await agentService.assignUserToAgent(userId, agentId);
    })
  );

  res.status(200).json({
    success: true,
    data: results,
    message: "Users assigned to agent successfully",
  });
});

export const searchAgents = catchAsync(async (req: Request, res: Response) => {
  const { query, moduleId } = req.query;

  if (!query || typeof query !== "string" || query.trim().length === 0) {
    throw new ApiError(400, "Search query is required");
  }

  const agents = await agentService.searchAgents(query as string, moduleId as string);

  res.status(200).json({
    success: true,
    data: agents,
  });
});

export const getAgentPerformance = catchAsync(async (req: Request, res: Response) => {
  const { agentId } = req.params;
  const { timeframe = "30d" } = req.query;

  const performance = await agentService.getAgentPerformance(agentId as string, timeframe as string);

  res.status(200).json({
    success: true,
    data: performance,
  });
});

export const getModuleDistribution = catchAsync(async (req: Request, res: Response) => {
  const { moduleId } = req.params;

  const distribution = await agentService.getModuleDistribution(moduleId as string);

  res.status(200).json({
    success: true,
    data: distribution,
  });
});

export const getAgentActivityLog = catchAsync(async (req: Request, res: Response) => {
  const { agentId } = req.params;
  const { limit = 50 } = req.query;

  const activityLog = await agentService.getAgentActivityLog(agentId as string, parseInt(limit as string));

  res.status(200).json({
    success: true,
    data: activityLog,
  });
});

export const getHierarchyStats = catchAsync(async (req: Request, res: Response) => {
  const { moduleId } = req.query;

  // Get agent statistics
  const agentStats = await agentService.getHierarchyStats(moduleId as string);

  res.status(200).json({
    success: true,
    data: agentStats,
  });
});
