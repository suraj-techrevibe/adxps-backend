import jwt from "jsonwebtoken";
import httpStatus from "http-status";
import { addDays, addMinutes, getUnixTime } from "date-fns";

import { tokenModel } from "../models";
import { TokenEnum } from "../lib/enums";
import { ApiError } from "../utils/apiError";
import { config } from "../constants/config";

function generateToken(
  userId: string,
  expires: number,
  type: string,
  secret: string
) {
  const payload = {
    exp: expires,
    iat: getUnixTime(new Date()),
    sub: userId,
    type,
  };
  return jwt.sign(payload, secret);
}

async function saveToken(
  token: string,
  userId: string,
  expires: Date,
  type: TokenEnum,
  blacklisted = false
) {
  const tokenDoc = await tokenModel.create({
    type,
    token,
    user: userId,
    expires,
    blacklisted,
  });
  return tokenDoc;
}

async function generateAuthTokens(userId: string) {
  const accessTokenExpires = addMinutes(
    new Date(),
    config.jwt.accessExpirationMinutes
  );
  const accessToken = generateToken(
    userId,
    getUnixTime(accessTokenExpires),
    TokenEnum.ACCESS,
    config.jwt.secrets.auth
  );

  const refreshTokenExpires = addDays(
    new Date(),
    config.jwt.refreshExpirationDays
  );
  const refreshToken = generateToken(
    userId,
    getUnixTime(refreshTokenExpires),
    TokenEnum.REFRESH,
    config.jwt.secrets.auth
  );

  await saveToken(refreshToken, userId, refreshTokenExpires, TokenEnum.REFRESH);

  return {
    access: {
      expires: accessTokenExpires,
      token: accessToken,
    },
    refresh: {
      expires: refreshTokenExpires,
      token: refreshToken,
    },
  };
}

async function verifyToken(token: string, type: TokenEnum, secret: string) {
  const payload = jwt.verify(token, secret);
  const tokenDoc = await tokenModel.findOne({
    blacklisted: false,
    token,
    type,
    user: payload.sub,
  });

  if (!tokenDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Token Not Found");
  }
  return tokenDoc;
}

async function deleteTokensByUserId(userId: string, type: TokenEnum) {
  return await tokenModel.deleteMany({
    type,
    user: userId,
  });
}

export { generateAuthTokens, verifyToken, deleteTokensByUserId };
