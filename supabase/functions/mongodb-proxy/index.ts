import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { MongoClient } from "npm:mongodb@6.3.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

let cachedClient: MongoClient | null = null;

async function getClient(): Promise<MongoClient> {
  if (cachedClient) return cachedClient;
  const uri = Deno.env.get("MONGODB_URI");
  if (!uri) throw new Error("MONGODB_URI not configured");
  cachedClient = new MongoClient(uri);
  await cachedClient.connect();
  return cachedClient;
}

const DB_NAME = "jobmatch";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, collection, filter, data, sort, limit, pipeline } = await req.json();
    const client = await getClient();
    const db = client.db(DB_NAME);
    const col = db.collection(collection);

    let result: unknown;

    switch (action) {
      case "find":
        result = await col.find(filter || {}).sort(sort || {}).limit(limit || 100).toArray();
        break;
      case "findOne":
        result = await col.findOne(filter || {});
        break;
      case "insertOne":
        result = await col.insertOne(data);
        break;
      case "insertMany":
        result = await col.insertMany(data);
        break;
      case "updateOne":
        result = await col.updateOne(filter, { $set: data });
        break;
      case "deleteOne":
        result = await col.deleteOne(filter);
        break;
      case "aggregate":
        result = await col.aggregate(pipeline || []).toArray();
        break;
      case "count":
        result = await col.countDocuments(filter || {});
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("MongoDB proxy error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
