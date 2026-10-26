import { customAlphabet } from "nanoid";
import httpStatus from "http-status";

import { agentReferralModel, userModel } from "../models";
import { AgentReferralStatusEnum, UserRightEnum } from "../lib/enums";
import { ApiError } from "../utils/apiError";
import { dispatchAuthEmail } from "../queues/queues";
import { config } from "../constants/config";

const generateInviteToken = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", 32);

const createPermissionByRole: Record<string, UserRightEnum> = {
  EVENT_AGENT: UserRightEnum.CREATE_EVENT_USERS,
  TRAVEL_AGENT: UserRightEnum.CREATE_TRAVEL_USERS,
  CONSULT_AGENT: UserRightEnum.CREATE_CONSULT_USERS,
  TAXATION_AGENT: UserRightEnum.CREATE_TAXATION_USERS,
};

export interface CreateAgentReferralData {
  name: string;
  email: string;
  phone: string;
  source: "FORM" | "INVITE";
}

export async function createReferral(agentId: string, data: CreateAgentReferralData) {
  const agent = await userModel.findById(agentId).select("role moduleId");
  if (!agent || !agent.role.endsWith("_AGENT") || !agent.moduleId) {
    throw new ApiError(httpStatus.FORBIDDEN, "Only an agent can add referrals");
  }

  const requiredPermission = createPermissionByRole[agent.role];
  const dbRolePermissions = await import("../constants/roles").then(({ roleRights }) => roleRights.get(agent.role) ?? []);
  if (!requiredPermission || !dbRolePermissions.includes(requiredPermission)) {
    throw new ApiError(httpStatus.FORBIDDEN, "You are not authorized to add referrals");
  }

  const inviteToken = data.source === "INVITE" ? generateInviteToken() : undefined;
  const referral = await agentReferralModel.create({
    agent: agent.id,
    moduleId: agent.moduleId,
    ...data,
    status: data.source === "INVITE" ? AgentReferralStatusEnum.INVITED : AgentReferralStatusEnum.PENDING,
    inviteToken,
  });

  if (inviteToken) {
    const signupUrl = `${config.clientDomains.auth}/signup?referralId=${referral.id}&referralToken=${inviteToken}`;
    dispatchAuthEmail("agent-referral-invitation", {
      name: data.name,
      email: data.email,
      module: agent.moduleId,
      signupUrl,
    });
  }

  return referral;
}

export async function getMyReferrals(agentId: string, page = 1, limit = 20) {
  return agentReferralModel.paginate({ agent: agentId }, { page, limit, sortBy: "createdAt:desc" });
}

export async function linkReferralToUser(referralId: string, inviteToken: string, userId: string, email: string) {
  const referral = await agentReferralModel.findOne({
    _id: referralId,
    inviteToken,
    email: email.toLowerCase(),
    status: AgentReferralStatusEnum.INVITED,
  });
  if (!referral) throw new ApiError(httpStatus.BAD_REQUEST, "Invalid or expired referral invitation");

  referral.linkedUser = userId as any;
  referral.status = AgentReferralStatusEnum.REGISTERED;
  await referral.save();
  return referral;
}
