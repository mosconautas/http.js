import axios, { AxiosError } from "axios";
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

export class AxiosHttpClient implements IHttpClient {
    constructor(
        private readonly _axios: axios.AxiosInstance,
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

            const response = await this._axios.request({
                url: url.toString(),
                method: method,
                data: method === HttpMethod.Get ? null : JSON.stringify(options.body),
                headers: headers,
                signal: options.timeoutInMilliseconds ? AbortSignal.timeout(options.timeoutInMilliseconds) : undefined,
            });

            return {
                body: response.data,
                headers: new Headers(Object.entries(response.headers)),
                statusCode: response.status,
            };
        } catch (error) {
            if (error instanceof HttpError) {
                throw error;
            }

            if (error instanceof AxiosError) {
                const httpResponse = new HttpResponse(
                    error.config?.url || "",
                    error.response?.data,
                    (error.response?.headers as any) ?? {},
                    error.response?.status || 500,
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

            throw new Error(error instanceof Error ? error.message : "An unknown error occurred during the request.");
        }
    }
}
