import { Alert } from 'react-native';

export type ErrorType = 'auth' | 'network' | 'validation' | 'server' | 'unknown';

export interface AppError {
    type: ErrorType;
    message: string;
    originalError?: unknown;
}

export function handleError(error: unknown, context?: string): AppError {
    const contextPrefix = context ? `[${context}] ` : '';

    // Handle fetch/network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
        return {
            type: 'network',
            message: `${contextPrefix}Network error. Please check your connection.`,
            originalError: error,
        };
    }

    // Handle Error objects with messages
    if (error instanceof Error) {
        const message = error.message.toLowerCase();

        // Auth errors
        if (message.includes('unauthorized') || message.includes('401') || message.includes('token')) {
            return {
                type: 'auth',
                message: `${contextPrefix}Session expired. Please login again.`,
                originalError: error,
            };
        }

        // Validation errors
        if (message.includes('validation') || message.includes('invalid') || message.includes('400')) {
            return {
                type: 'validation',
                message: `${contextPrefix}${error.message}`,
                originalError: error,
            };
        }

        // Server errors
        if (message.includes('500') || message.includes('server')) {
            return {
                type: 'server',
                message: `${contextPrefix}Server error. Please try again later.`,
                originalError: error,
            };
        }

        return {
            type: 'unknown',
            message: `${contextPrefix}${error.message}`,
            originalError: error,
        };
    }

    // Handle string errors
    if (typeof error === 'string') {
        return {
            type: 'unknown',
            message: `${contextPrefix}${error}`,
            originalError: error,
        };
    }

    return {
        type: 'unknown',
        message: `${contextPrefix}An unexpected error occurred.`,
        originalError: error,
    };
}

export function showErrorAlert(error: AppError, onAuthError?: () => void): void {
    if (error.type === 'auth' && onAuthError) {
        Alert.alert('Session Expired', error.message, [
            { text: 'OK', onPress: onAuthError },
        ]);
        return;
    }

    Alert.alert('Error', error.message, [{ text: 'OK' }]);
}

// Log error for debugging (could send to analytics in production)
export function logError(error: AppError): void {
    console.error(`[${error.type.toUpperCase()}]`, error.message, error.originalError);
}
