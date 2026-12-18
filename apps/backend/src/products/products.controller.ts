import { Body, Controller, Post } from '@nestjs/common';

interface AiDetectBody {
  imageBase64: string;
}

@Controller('products')
export class ProductsController {
  @Post('ai-detect')
  async detectProduct(@Body() body: AiDetectBody) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your-gemini-api-key-here') {
      return {
        detected: false,
        message: 'GEMINI_API_KEY is not configured in .env',
      };
    }

    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(body.imageBase64 || '');
    if (!match) {
      return { detected: false, message: 'Invalid image data' };
    }

    const mimeType = match[1];
    const data = match[2];

    const prompt = [
      'Identify this supermarket product from the image.',
      'Return ONLY valid JSON with keys:',
      'name (string, e.g. "Sunrich Refined Sunflower Oil 1L"),',
      'brand (string, e.g. "Sunrich"),',
      'category (one of: "Staples & Grains", "Dairy & Beverages", "Snacks & Biscuits", "Personal Care", "Cooking Oils"),',
      'unit (one of: "Piece", "Kg", "Gram", "Litre", "Packet", "Box"),',
      'sellingPrice (number, estimated INR price),',
      'mrp (number, estimated INR MRP),',
      'gstRate (number, one of 0, 5, 12, 18, 28).',
    ].join(' ');

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }, { inlineData: { mimeType, data } }],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) {
      return { detected: false, message: `Gemini API error (${res.status})` };
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return { detected: true, ...parsed };
  }
}
