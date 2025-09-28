import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { remitCurrencyModel } from "../../models";

async function addConversionFeesToCurrencies() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Adding conversion fees to currencies...");
    const result = await remitCurrencyModel.updateMany(
      { fee: { $exists: true } },
      [{ $set: { conversionFees: { default: 0 } } }, { $unset: ["fee"] }]
    );
    logger.info(`Updated ${result.modifiedCount} currencies`);
  } catch (error: unknown) {
    logger.error(error);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info("Closed MongoDB connection");
    }

    process.exit(0);
  }
}

export { addConversionFeesToCurrencies };
