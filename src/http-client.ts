import { Any } from "@mosconautas/types";
import { HttpMethod, HttpStatusCode } from "./enums";

export interface IHttpClient {
	request<T = Any>(request: IHttpClient.Request): Promise<IHttpClient.Response<T>>;
}

export namespace IHttpClient {
	export interface Request {
		url: URL | string;
		method: HttpMethod;
		body?: Any;
		headers?: Record<string, string>;
	}

	export interface Response<T = Any> {
		body: T | null;
		headers: Headers;
		statusCode: HttpStatusCode;
	}
}
