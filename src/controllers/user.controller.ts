import express from "express";
import httpStatus from "http-status";

import { userService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { HydratedUser } from "../models";
import { UserRightEnum } from "../lib/enums";

const getUsers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["role", "search", "fiscalYear"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filter.fiscalYear) {
      const fiscalYearsList = Array.isArray(filter.fiscalYear)
        ? filter.fiscalYear
        : [filter.fiscalYear];

      const dateRanges = fiscalYearsList
        .map((fy: string) => {
          const [startYearStr, endYearStr] = fy.split("/");
          const startYear = parseInt(startYearStr, 10);
          const endYear = parseInt(endYearStr, 10);
          if (!isNaN(startYear) && !isNaN(endYear)) {
            return {
              $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
              $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dateRanges.length === 1) {
        filter.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filter.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filter.fiscalYear;
    }

    const result = await userService.queryUsers(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getMyProfile = catchAsync(
  (req: express.Request, res: express.Response) => {
    res.status(httpStatus.OK).send(req.user);
  }
);

const getMyManagedUsers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");

    const currentUser = req.user as HydratedUser & { authorizedPermissions?: string[] };
    if (currentUser.role.endsWith("_AGENT")) {
      const permissionByRole: Record<string, UserRightEnum> = {
        EVENT_AGENT: UserRightEnum.VIEW_EVENT_USERS,
        TRAVEL_AGENT: UserRightEnum.VIEW_TRAVEL_USERS,
        CONSULT_AGENT: UserRightEnum.VIEW_CONSULT_USERS,
        TAXATION_AGENT: UserRightEnum.VIEW_TAXATION_USERS,
      };
      const requiredPermission = permissionByRole[currentUser.role];
      if (!requiredPermission || !currentUser.authorizedPermissions?.includes(requiredPermission)) {
        throw new ApiError(httpStatus.FORBIDDEN, "You are not authorized to view managed users");
      }
    }

    const { page = 1, limit = 10, search } = req.query;
    const userId = (req.user as HydratedUser).id;

    const query: any = {
      $or: [{ agentId: userId }, { referredBy: userId }],
      isDeleted: { $ne: true }
    };

    if (search) {
      query.$or = query.$or.map((q: any) => ({
        ...q,
        $or: [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ]
      }));
    }

    const options = {
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      sortBy: "createdAt:desc",
    };

    const result = await userService.queryUsers(query, options);
    res.status(httpStatus.OK).send(result);
  }
);

const updateMyProfile = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const user = await userService.updateUserById((req.user as HydratedUser)?.id?.toString(), req.body);
    res.status(httpStatus.OK).send({ message: "Profile updated successfully", user });
  }
);

const getUserById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = await userService.getUserById(req.params.userId as string);

    if (!user) {
      throw new ApiError(httpStatus.NOT_FOUND, "No user found");
    }

    res.status(httpStatus.OK).send(user);
  }
);

const updateUserRoleById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = await userService.updateUserById(req.params.userId as string, req.body);

    if (!user) {
      throw new ApiError(httpStatus.NOT_FOUND, "No user found");
    }

    res.status(httpStatus.OK).send(user);
  }
);

// Avatar management controllers
const uploadAvatar = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.file) {
      throw new ApiError(httpStatus.BAD_REQUEST, "No file uploaded");
    }

    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const user = await userService.uploadAvatar((req.user as HydratedUser)._id.toString(), req.file);
    res.status(httpStatus.OK).send({ message: "Avatar uploaded successfully", user });
  }
);

const deleteAvatar = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const user = await userService.deleteAvatar((req.user as HydratedUser)._id.toString());
    res.status(httpStatus.OK).send({ message: "Avatar deleted successfully", user });
  }
);

// Address management controllers
const addAddress = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const user = await userService.addAddress((req.user as HydratedUser)._id.toString(), req.body);
    res.status(httpStatus.OK).send({ message: "Address added successfully", user });
  }
);

const updateAddress = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const user = await userService.updateAddress((req.user as HydratedUser)._id.toString(), req.params.addressId as string, req.body);
    res.status(httpStatus.OK).send({ message: "Address updated successfully", user });
  }
);

const deleteAddress = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const user = await userService.deleteAddress((req.user as HydratedUser)._id.toString(), req.params.addressId as string);
    res.status(httpStatus.OK).send({ message: "Address deleted successfully", user });
  }
);

const deleteUser = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const requestingUser = req.user as HydratedUser | undefined;
    if (requestingUser?.id?.toString() === req.params.userId) {
      throw new ApiError(httpStatus.BAD_REQUEST, "You cannot delete your own account");
    }

    await userService.deleteUserById(req.params.userId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

const setDefaultAddress = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const user = await userService.setDefaultAddress((req.user as HydratedUser)._id.toString(), req.params.addressId as string);
    res.status(httpStatus.OK).send({ message: "Default address updated successfully", user });
  }
);

export {
  getUsers,
  getMyProfile,
  getMyManagedUsers,
  updateMyProfile,
  getUserById,
  updateUserRoleById,
  deleteUser,
  uploadAvatar,
  deleteAvatar,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress
};
