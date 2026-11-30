// TODO: validate with a Zod schema at the trust boundary.
export interface IncomingFeedDto {
  readonly id: string;
  readonly sourceCameraId: string;
  readonly sourceLocation: string;
  readonly sourceCompanyId: string;
  readonly frameStartTimestamp: string;
  readonly frameEndTimestamp: string;
  readonly framesDuration: string;
  readonly frameDescription: string;
  /** Producer-defined JSON; its shape is not fixed yet. */
  readonly metadata: Record<string, unknown>;
}
