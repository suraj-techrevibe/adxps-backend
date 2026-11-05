import jwt from "jsonwebtoken";
import httpStatus from "http-status";
import { addDays, addMinutes, getUnixTime } from "date-fns";

import { tokenModel } from "../models";
import { TokenEnum } from "../lib/enums";
import { ApiError } from "../utils/apiError";
import { config } from "../constants/config";

function generateToken(
  sub: string,
  type: TokenEnum,
  expiredAt: string | number | Date,
  secret: string,
  sessionId?: string
) {
  const payload = {
    sub,
    type,
    ...(sessionId ? { sid: sessionId } : {}),
    iat: getUnixTime(new Date()),
    exp: getUnixTime(expiredAt),
  };
  return jwt.sign(payload, secret);
}

async function saveToken(
  type: TokenEnum,
  token: string,
  userId: string,
  expiredAt: Date,
  blacklisted = false
) {
  const tokenDoc = await tokenModel.create({
    type,
    token,
    user: userId,
    expiredAt,
    blacklisted,
  });
  return tokenDoc;
}

async function generateAuthTokens(userId: string, sessionId?: string) {
  const accessTokenExpires = addMinutes(
    new Date(),
    config.jwt.accessExpirationMinutes
  );
  const accessToken = generateToken(
    userId,
    TokenEnum.ACCESS,
    accessTokenExpires,
    config.jwt.secrets.auth,
    sessionId
  );

  const refreshTokenExpires = addDays(
    new Date(),
    config.jwt.refreshExpirationDays
  );
  const refreshToken = generateToken(
    userId,
    TokenEnum.REFRESH,
    refreshTokenExpires,
    config.jwt.secrets.auth,
    sessionId
  );

  await saveToken(TokenEnum.REFRESH, refreshToken, userId, refreshTokenExpires);

  return {
    access: {
      token: accessToken,
      expiredAt: accessTokenExpires,
    },
    refresh: {
      token: refreshToken,
      expiredAt: refreshTokenExpires,
    },
  };
}

async function decodeToken(
  token: string,
  secret: string,
  options?: {
    expiredMessage?: string;
    invalidMessage?: string;
    failedMessage?: string;
  }
) {
  return new Promise<string | jwt.JwtPayload>((resolve, reject) => {
    jwt.verify(token, secret, (err, decoded) => {
      if (err) {
        if (err.name === "TokenExpiredError") {
          return reject(
            new ApiError(
              httpStatus.UNAUTHORIZED,
              options?.expiredMessage || "Token expired"
            )
          );
        }

        if (err.name === "JsonWebTokenError") {
          return reject(
            new ApiError(
              httpStatus.UNAUTHORIZED,
              options?.invalidMessage || "Invalid token"
            )
          );
        }

        return reject(
          new ApiError(
            httpStatus.UNAUTHORIZED,
            options?.failedMessage || "Failed to verify token"
          )
        );
      }

      if (!decoded) {
        return reject(
          new ApiError(
            httpStatus.UNAUTHORIZED,
            options?.invalidMessage || "Invalid token"
          )
        );
      }

      resolve(decoded);
    });
  });
}

async function verifyToken(type: TokenEnum, token: string, secret: string) {
  const payload = await decodeToken(token, secret);
  const tokenDoc = await tokenModel.findOne({
    type,
    token,
    user: payload.sub,
    blacklisted: false,
  });

  if (!tokenDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Token Not Found");
  }
  return tokenDoc;
}

async function deleteTokensByUserId(type: TokenEnum, userId: string) {
  return await tokenModel.deleteMany({
    type,
    user: userId,
  });
}

export {
  generateToken,
  generateAuthTokens,
  decodeToken,
  verifyToken,
  deleteTokensByUserId,
};
