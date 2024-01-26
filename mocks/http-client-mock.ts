import { JestMock } from "@mosconautas/test";
import { IHttpClient } from "../src";

export class HttpClientMock extends JestMock implements IHttpClient {
	public get request(): jest.Mock {
		return this.that;
	}
}
