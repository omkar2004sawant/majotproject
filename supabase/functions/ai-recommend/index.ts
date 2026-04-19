import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { userSkills, userDesiredRole, userExperience, userLocation, jobs } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const jobSummaries = jobs.map((j: any) => 
      `ID:${j.id} | ${j.title} at ${j.company} | ${j.location} | ${j.job_type} | Skills: ${(j.skills || []).join(', ')} | Salary: ${j.salary_min || 'N/A'}-${j.salary_max || 'N/A'}`
    ).join('\n');

    const systemPrompt = `You are an expert AI career advisor. Go FAR beyond simple keyword matching when ranking jobs. Analyze:

1. **Transferable skills** – e.g. someone with "React" likely knows JavaScript, component design, state management. Someone with "Python" likely can pick up data scripting roles.
2. **Skill adjacency & ecosystems** – e.g. "Docker" relates to DevOps, CI/CD, Kubernetes. "SQL" relates to data engineering, analytics, backend.
3. **Role alignment** – match the user's desired role title to job titles semantically (e.g. "Frontend Developer" ≈ "UI Engineer" ≈ "React Developer").
4. **Experience level fit** – junior roles for low experience, senior roles for high experience. Consider if the job's requirements are realistic for the user.
5. **Location & work style** – prefer jobs matching the user's location or remote preferences.
6. **Career growth trajectory** – consider whether the job would be a logical next step, not just a lateral move.
7. **Industry & domain relevance** – a machine learning engineer might thrive at an AI company even if exact skill keywords differ.

Be generous with scoring when skills are conceptually related. A React developer should score well on a "Vue.js" job because the core concepts transfer. A Python developer should score on "data analysis" roles even without explicit "pandas" listed.

Return your analysis using the provided tool.`;

    const userPrompt = `## User Profile
- Skills: ${(userSkills || []).join(', ') || 'Not specified'}
- Desired Role: ${userDesiredRole || 'Open to opportunities'}
- Experience: ${userExperience || 'Not specified'} years
- Preferred Location: ${userLocation || 'Flexible'}

## Available Jobs
${jobSummaries}

Rank ALL jobs for this user. For each job, provide a match score (0-100) and a specific reason explaining WHY it's a good fit based on skill transferability, career trajectory, and role alignment — NOT just keyword overlap.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "rank_jobs",
              description: "Return ranked job recommendations with scores and reasons",
              parameters: {
                type: "object",
                properties: {
                  recommendations: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        job_id: { type: "string", description: "The job ID" },
                        score: { type: "number", description: "Match score 0-100" },
                        reason: { type: "string", description: "Brief explanation of why this job is a good fit (1-2 sentences)" },
                      },
                      required: ["job_id", "score", "reason"],
                      additionalProperties: false,
                    },
                  },
                  summary: { type: "string", description: "A brief overall career advice summary for the user (2-3 sentences)" },
                },
                required: ["recommendations", "summary"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "rank_jobs" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits in workspace settings." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (!toolCall?.function?.arguments) {
      throw new Error("No tool call response from AI");
    }

    const result = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("AI recommend error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
