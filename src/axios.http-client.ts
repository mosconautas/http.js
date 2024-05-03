import { AxiosError, type Axios } from "axios";
import { HttpMethod } from "./enums";
import { HttpBadRequest, HttpError, HttpForbidden, HttpNotFound, HttpServerError, HttpUnauthorized } from "./facade";
import type { IHttpClient } from "./http-client";

export class AxiosHttpClient implements IHttpClient {
    constructor(
        private readonly _axios: Axios,
        private readonly _settings?: {
            baseUrl?: string | URL;
        }
    ) {}

    public async request<T = any>({ method, ...options }: IHttpClient.Request): Promise<IHttpClient.Response<T>> {
        const headers = Object.assign(
            { Accept: "application/json", "Content-Type": "application/json" },
            options.headers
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
                switch (error.response?.status) {
                    case 400:
                        throw new HttpBadRequest(error.response.data);
                    case 401:
                        throw new HttpUnauthorized();
                    case 403:
                        throw new HttpForbidden();
                    case 404:
                        throw new HttpNotFound(error.response.config.url ?? options.url.toString());
                    default:
                        throw new HttpServerError();
                }
            }

            throw new HttpServerError();
        }
    }
}
