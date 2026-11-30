# AI knowledge content setup

This implementation preserves the existing public content and adds a database-backed FAQ source for the AI assistant.

## Preserved content inventory

- Privacy Policy and Terms of Service: 6 scopes × 2 documents in `siteContents`:
  Core, Travel, Consult, Event, Taxation, and Kirtan Saanjh.
- FAQs: 5 existing module sets × 5 entries in `faqs`:
  Core, Travel, Consult, Event, and Taxation.
- Existing frontend FAQ constants remain as fallbacks. They are not deleted or rewritten.

## Runtime configuration

The backend must have these values configured:

- `MONGODB_URL`
- `OLLAMA_BASE_URL`
- `OLLAMA_EMBEDDING_MODEL`
- `QDRANT_URL`
- `QDRANT_COLLECTION`

Optional Qdrant authentication uses `QDRANT_API_KEY`.

## First-time activation

Run from the backend repository after MongoDB, Ollama, and Qdrant are reachable:

```bash
ollama pull nomic-embed-text
pnpm run seed:faqs
pnpm run index:ai-knowledge
```

The pulled model name must match `OLLAMA_EMBEDDING_MODEL`. The default setup uses
`nomic-embed-text`; chat models such as `llama3.2:3b` are not embedding models.

`seed:faqs` is an upsert keyed by module scope and the original FAQ ID. It does not delete existing records. `index:ai-knowledge` indexes all published, non-deleted policy and FAQ records and can be safely rerun.

## Ongoing synchronization

- Saving a published policy or FAQ replaces its source vectors.
- Unpublishing or deleting a policy or FAQ removes its vectors.
- Qdrant payloads include `sourceType`, `sourceId`, `scope`, `title`, `url`, `visibility`, `published`, and `chunkIndex`.
- The AI retrieval filter only accepts public, published payloads.

If an embedding or Qdrant request is unavailable, the content save remains durable and the failure is logged. Rerun `pnpm run index:ai-knowledge` after the AI services recover.

