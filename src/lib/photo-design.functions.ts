import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const requestSchema = z.object({
  style: z.enum(["custom-design", "outfit-match"]),
  imageDataUrl: z
    .string()
    .max(1_500_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,/),
  notes: z.string().trim().max(500),
});

export const suggestPhotoDesign = createServerFn({ method: "POST" })
  .inputValidator((data) => requestSchema.parse(data))
  .handler(async ({ data }) => {
    const { streamResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const brief =
      data.style === "custom-design"
        ? `Study the uploaded jewellery inspiration photo and suggest three distinct custom artificial-jewellery design directions rooted in Indian craft. Describe the silhouette, materials/finishes, color accents, and one practical detail for each. Treat the image as inspiration, not a request to copy a protected brand or exact design. User's notes: ${data.notes || "No extra notes."}`
        : `Study the uploaded outfit photo, focusing on visible colors, neckline, fabric feel, and occasion cues. Suggest three complementary artificial-jewellery pairings inspired by Indian styles, with a short reason for each and a simple styling tip. Do not claim to know anything that is not visible. User's notes: ${data.notes || "No extra notes."}`;

    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: brief },
              { type: "input_image", image_url: data.imageDataUrl, detail: "auto" },
            ],
          },
        ],
      });

      let text = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") text += event.delta;
      }
      if (!text.trim()) return { ok: false as const, message: "No suggestion came back. Please try again." };
      return { ok: true as const, text: text.trim() };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("Mokkashi photo suggestion failed", {
          code: error.code,
          httpStatus: error.httpStatus,
          outcome: error.outcome,
          ids: error.ids,
        });
        if (error.httpStatus === 402) {
          return {
            ok: false as const,
            message: "Photo suggestions are temporarily unavailable because this project needs AI credits.",
          };
        }
        if (error.httpStatus === 403) {
          return { ok: false as const, message: "AI photo suggestions are not available in this workspace right now." };
        }
      }
      console.error("Mokkashi photo suggestion could not be completed.");
      return { ok: false as const, message: "We couldn't create suggestions just now. Your photo is still here to retry." };
    }
  });