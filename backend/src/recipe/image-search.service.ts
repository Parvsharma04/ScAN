import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../config/config.service';

@Injectable()
export class ImageSearchService {
    private readonly PEXELS_API_URL = 'https://api.pexels.com/v1/search';

    constructor(private configService: AppConfigService) { }

    /**
     * Search for a food image based on the recipe title
     */
    async searchImage(query: string): Promise<string | null> {
        const apiKey = this.configService.pexelsApiKey;

        if (!apiKey) {
            console.warn('⚠️ PEXELS_API_KEY not set. Returning null for image search.');
            return null;
        }

        try {
            // Clean up query: remove common recipe words to get better image results
            // e.g. "Spicy Chicken Curry" -> "Chicken Curry"
            const cleanQuery = this.cleanQuery(query);

            const response = await axios.get(this.PEXELS_API_URL, {
                headers: {
                    Authorization: apiKey,
                },
                params: {
                    query: cleanQuery,
                    per_page: 1,
                    orientation: 'landscape',
                    size: 'medium',
                },
                timeout: 5000,
            });

            if (response.data.photos && response.data.photos.length > 0) {
                return response.data.photos[0].src.medium;
            }

            return null;
        } catch (error) {
            console.error(`Error searching image for "${query}":`, error.message);
            return null;
        }
    }

    /**
     * Clean up recipe title for better image search results
     */
    private cleanQuery(query: string): string {
        return query
            .replace(/recipe|easy|quick|best|delicious|homemade|style|with/gi, '')
            .replace(/\s+/g, ' ')
            .trim();
    }
}
