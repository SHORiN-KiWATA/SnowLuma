// 0x924E_1 — let blacklisted people ask to join a group again. Command and
// tags match the QQ NT client's own groupBlacklistDelApply request. The reply
// lists the accounts that were NOT removed, so envelope errorCode=0 alone does
// not mean everyone was.

import { protobuf_decode, protobuf_encode } from '@snowluma/proton';
import type { OidbBase } from '@snowluma/proto-defs/oidb';
import type { Oidb0x924eReq, Oidb0x924eResp } from '@snowluma/proto-defs/oidb-actions/base';
import { invokeOidb, type OidbSender } from '../../oidb-service';

export namespace DeleteGroupBlacklist {
    export const command = 0x924e;
    export const subCommand = 1;

    export interface Params {
        groupId: number;
        userIds: number[];
    }

    export type Deps = OidbSender;

    export const serialize = (_ctx: Deps, p: Params): Oidb0x924eReq => ({
        groupId: BigInt(p.groupId),
        userIds: p.userIds.map((id) => BigInt(id)),
    });

    /** The accounts the server refused to remove. */
    export const deserialize = (_ctx: Deps, body: Oidb0x924eResp): number[] =>
        (body.failedUserIds ?? []).map(Number);

    export const encode = (env: OidbBase<Oidb0x924eReq>): Uint8Array =>
        protobuf_encode<OidbBase<Oidb0x924eReq>>(env);

    export const decode = (bytes: Uint8Array): OidbBase<Oidb0x924eResp> =>
        protobuf_decode<OidbBase<Oidb0x924eResp>>(bytes);

    export const invoke = (deps: Deps, params: Params): Promise<number[]> =>
        invokeOidb(deps, DeleteGroupBlacklist, params);
}
