import { HttpMethod } from "./enums";
import {
    HttpBadRequest,
    HttpError,
    HttpForbidden,
    HttpInternalServerError,
    HttpNotFound,
    HttpResponse,
    HttpUnauthorized,
    HttpUnprocessableEntity,
} from "./facade";
import type { IHttpClient } from "./http-client";

export class FetchHttpClient implements IHttpClient {
    constructor(
        private readonly _fetch: typeof fetch,
        private readonly _settings?: {
            baseUrl?: string | URL;
        },
    ) {}

    public async request<T = any>({ method, ...options }: IHttpClient.Request): Promise<IHttpClient.Response<T>> {
        const headers = Object.assign(
            { Accept: "application/json", "Content-Type": "application/json" },
            options.headers,
        );

        try {
            const url = new URL(options.url, this._settings?.baseUrl);
            if (options.params) {
                const params = new URLSearchParams(options.params);

                for (const [key, value] of params) {
                    url.searchParams.append(key, value);
                }
            }

            return await this._fetch(url, {
                method: method,
                body: method === HttpMethod.Get ? null : JSON.stringify(options.body),
                headers: headers,
                signal: options.timeoutInMilliseconds ? AbortSignal.timeout(options.timeoutInMilliseconds) : undefined,
            }).then(this._handleResponse.bind(this));
        } catch (error) {
            if (error instanceof HttpError) {
                throw error;
            }

            throw new Error(error instanceof Error ? error.message : "An unknown error occurred during the request.");
        }
    }

    private async _handleResponse<T = any>(response: Response): Promise<IHttpClient.Response<T>> {
        const body = await this._handleBody(response);

        if (response.ok) {
            return {
                body: response.status === 204 ? null : body,
                statusCode: response.status,
                headers: response.headers,
            };
        }

        const httpResponse = new HttpResponse(
            response.url,
            body,
            Object.fromEntries(response.headers.entries()),
            response.status,
        );

        switch (httpResponse.statusCode) {
            case 400:
                throw new HttpBadRequest(httpResponse);
            case 401:
                throw new HttpUnauthorized(httpResponse);
            case 403:
                throw new HttpForbidden(httpResponse);
            case 404:
                throw new HttpNotFound(httpResponse);
            case 422:
                throw new HttpUnprocessableEntity(httpResponse);
            case 500:
                throw new HttpInternalServerError(httpResponse);
            default:
                throw new HttpError(httpResponse, "An unexpected server error occurred.");
        }
    }

    private async _handleBody(response: Response) {
        if (!response.body) {
            return null;
        }

        if (response.headers.get("content-type")?.includes("application/json")) {
            return await response.json();
        }

        return await response.text();
    }
}
