import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiHintResponse, AiEvaluationResponse } from '@codearena/shared-types';

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly provider: string;

  constructor(private readonly config: ConfigService) {
    this.provider = config.get('AI_PROVIDER', 'openai');
  }

  async generateHint(
    problemDescription: string,
    code: string,
    language: string,
  ): Promise<AiHintResponse> {
    const prompt = `You are an expert programming tutor. A student is working on a coding problem.
Give them a helpful hint WITHOUT revealing the complete solution.

Problem:
${problemDescription}

Student's current code (${language}):
\`\`\`${language}
${code}
\`\`\`

Provide:
1. A conceptual hint that guides thinking
2. An optimization suggestion if the approach has inefficiencies

Respond in JSON format:
{
  "hint": "...",
  "optimizationSuggestion": "..." or null,
  "conceptualGuidance": "..."
}`;

    const response = await this.callAI([
      { role: 'system', content: 'You are a helpful programming tutor. Always respond with valid JSON.' },
      { role: 'user', content: prompt },
    ]);

    try {
      return JSON.parse(response) as AiHintResponse;
    } catch {
      return {
        hint: response,
        optimizationSuggestion: null,
        conceptualGuidance: response,
      };
    }
  }

  async evaluateApproach(
    problemDescription: string,
    studentApproach: string,
  ): Promise<AiEvaluationResponse> {
    const prompt = `You are an expert in algorithms and data structures.

Problem:
${problemDescription}

Student's described approach:
${studentApproach}

Evaluate this approach and respond in JSON format:
{
  "isCorrect": true/false,
  "timeComplexity": "O(...)",
  "spaceComplexity": "O(...)",
  "feedback": "Detailed feedback on the approach",
  "betterApproach": "Description of a better approach if exists" or null,
  "optimizations": ["optimization 1", "optimization 2"]
}`;

    const response = await this.callAI([
      { role: 'system', content: 'You are an algorithms expert. Always respond with valid JSON.' },
      { role: 'user', content: prompt },
    ]);

    try {
      return JSON.parse(response) as AiEvaluationResponse;
    } catch {
      return {
        isCorrect: false,
        timeComplexity: 'Unknown',
        spaceComplexity: 'Unknown',
        feedback: response,
        betterApproach: null,
        optimizations: [],
      };
    }
  }

  private async callAI(messages: OpenAIMessage[]): Promise<string> {
    if (this.provider === 'ollama') {
      return this.callOllama(messages);
    }
    return this.callOpenAI(messages);
  }

  private async callOpenAI(messages: OpenAIMessage[]): Promise<string> {
    const apiKey = this.config.get('OPENAI_API_KEY');
    if (!apiKey) throw new ServiceUnavailableException('AI service not configured');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages,
        temperature: 0.3,
        max_tokens: 1000,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      this.logger.error(`OpenAI API error: ${error}`);
      throw new ServiceUnavailableException('AI service temporarily unavailable');
    }

    const data = await response.json() as any;
    return data.choices[0]?.message?.content || '';
  }

  private async callOllama(messages: OpenAIMessage[]): Promise<string> {
    const baseUrl = this.config.get('OLLAMA_BASE_URL', 'http://localhost:11434');
    const model = this.config.get('OLLAMA_MODEL', 'llama3.2');

    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        format: 'json',
      }),
    });

    if (!response.ok) {
      throw new ServiceUnavailableException('Ollama service unavailable');
    }

    const data = await response.json() as any;
    return data.message?.content || '';
  }
}
