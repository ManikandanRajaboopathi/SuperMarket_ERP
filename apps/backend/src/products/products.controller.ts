import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AiDetectRequestDto } from './dto/ai-detect.request';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  @Post('ai-detect')
  @ApiOperation({
    summary: 'Detect a supermarket product from an image (optional AI integration)',
    description:
      'Optional integration. Requires `GEMINI_API_KEY`; without it the endpoint reports that it is not configured. Never a prerequisite for local billing.',
  })
  @ApiHeader({
    name: 'X-Goog-Api-Key',
    required: false,
    description: 'Server-supplied integration key; never sent by a client',
  })
  @ApiOkResponse({ description: 'Detection result, or a structured not-configured/invalid payload' })
  @ApiBadRequestResponse({ description: 'Payload failed DTO validation' })
  async detectProduct(@Body() body: AiDetectRequestDto) {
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

    // The key travels in a header rather than a query string so it can never be
    // captured by an error message, an access log or a proxy log (C6).
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }, { inlineData: { mimeType, data } }],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      },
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
