import mongoose from "mongoose";

import { config } from "../../constants/config";
import * as aiKnowledgeService from "../../services/aiKnowledge.service";

async function indexAiKnowledge() {
  await mongoose.connect(config.mongoose.url);
  const result = await aiKnowledgeService.reindexPublishedKnowledge();
  console.log(
    `Indexed ${result.siteContents} site documents and ${result.faqs} FAQs.`
  );
  await mongoose.connection.close();
}

indexAiKnowledge().catch(async (error) => {
  console.error("AI knowledge indexing failed:", error);
  await mongoose.connection.close();
  process.exitCode = 1;
});
