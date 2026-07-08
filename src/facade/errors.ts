import { DomainException } from "@mosconautas/error";
import { HttpStatusCode } from "../enums";

export class HttpResponse {
    constructor(
        public readonly url: string | URL,
        public readonly body: string | null,
        public readonly headers: Record<string, string>,
        public readonly statusCode: HttpStatusCode,
    ) {}

    public toJSON(): Record<string, any> {
        return {
            url: this.url.toString(),
            body: this.body,
            headers: this.headers,
            statusCode: this.statusCode,
        };
    }
}

export class HttpError extends DomainException {
    public readonly response: HttpResponse;

    constructor(response: HttpResponse, message: string) {
        super(message);
        this.response = response;
    }

    public get body(): string | null {
        return this.response.body;
    }

    public get url(): string {
        return this.response.url.toString();
    }

    public get headers(): Record<string, string> {
        return this.response.headers;
    }

    public get statusCode(): HttpStatusCode {
        return this.response.statusCode;
    }

    public toJSON(): Record<string, any> {
        return Object.assign(super.toJSON(), {
            response: this.response.toJSON(),
        });
    }
}

export class HttpBadRequest extends HttpError {
    constructor(response: HttpResponse, message?: string) {
        super(response, message ?? `Bad Request: "${JSON.stringify(response.body)}"`);
    }
}

export class HttpForbidden extends HttpError {
    constructor(response: HttpResponse, message?: string) {
        super(response, message ?? "The request was forbidden.");
    }
}

export class HttpNotFound extends HttpError {
    constructor(response: HttpResponse, message?: string) {
        super(response, message ?? "The requested resource was not found.");
    }
}

export class HttpInternalServerError extends HttpError {
    constructor(response: HttpResponse, message?: string) {
        super(response, message ?? "An unexpected server error occurred.");
    }
}

export class HttpUnauthorized extends HttpError {
    constructor(response: HttpResponse, message?: string) {
        super(response, message ?? "The request was not authorized.");
    }
}

export class HttpUnprocessableEntity extends HttpError {
    constructor(response: HttpResponse, message?: string) {
        super(response, message ?? "The request was well-formed but could not be processed.");
    }
}
