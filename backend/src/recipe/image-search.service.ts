import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../config/config.service';

/** Finds a photo for a recipe on Pexels. Optional: without PEXELS_API_KEY recipes have no photo. */
@Injectable()
export class ImageSearchService {
  private readonly logger = new Logger('ImageSearch');

  constructor(private readonly config: AppConfigService) {}

  async find(recipeName: string): Promise<string | null> {
    const apiKey = this.config.pexelsApiKey;
    if (!apiKey) return null;
    try {
      const response = await axios.get<{
        photos?: { src: { medium: string } }[];
      }>('https://api.pexels.com/v1/search', {
        headers: { Authorization: apiKey },
        params: {
          query: `${recipeName} food`,
          per_page: 1,
          orientation: 'landscape',
        },
        timeout: 5_000,
      });
      return response.data.photos?.[0]?.src.medium ?? null;
    } catch (error) {
      this.logger.warn(
        `No photo for "${recipeName}": ${(error as Error).message}`,
      );
      return null;
    }
  }
}
