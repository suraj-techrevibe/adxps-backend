import express from "express";
import httpStatus from "http-status";
import { ModuleEnum } from "../models";
import { roleService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { UserRightEnum } from "../lib/enums/userRight.enum";

const createRole = catchAsync(async (req: express.Request, res: express.Response) => {
  const role = await roleService.createRole(req.body);
  res.status(httpStatus.CREATED).send(role);
});

const getRoles = catchAsync(async (req: express.Request, res: express.Response) => {
  const filter = filterObject(req.query, ["name", "fiscalYear"]);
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

  const result = await roleService.queryRoles(filter, options);
  res.send(result);
});

const getRole = catchAsync(async (req: express.Request, res: express.Response) => {
  const role = await roleService.getRoleById(req.params.roleId as string);
  if (!role) {
    res.status(httpStatus.NOT_FOUND).send({ message: "Role not found" });
    return;
  }
  res.send(role);
});

const updateRole = catchAsync(async (req: express.Request, res: express.Response) => {
  const role = await roleService.updateRoleById(req.params.roleId as string, req.body);
  res.send(role);
});

const deleteRole = catchAsync(async (req: express.Request, res: express.Response) => {
  const role = await roleService.getRoleById(req.params.roleId as string);
  if (!role) {
    res.status(httpStatus.NOT_FOUND).send({ message: "Role not found" });
    return;
  }
  if (role.isStatic) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Cannot delete static system role");
  }
  role.isDeleted = true;
  role.deletedAt = new Date();
  await role.save();
  res.status(httpStatus.NO_CONTENT).send();
});

const getMetadata = catchAsync(async (req: express.Request, res: express.Response) => {
  res.send({
    permissions: Object.values(UserRightEnum),
    modules: Object.values(ModuleEnum),
  });
});

export {
  createRole,
  getRoles,
  getRole,
  updateRole,
  deleteRole,
  getMetadata,
};
