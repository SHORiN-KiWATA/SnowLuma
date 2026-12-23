// 0x924D_1 — page through the members a group refuses to let back in (the
// list `KickMember` adds to with rejectAddRequest). Command and tags match the
// QQ NT client's own groupBlacklistGetAllApply request: 2 is the page size and
// 3 the offset, not the other way round. The client asks for 500 at a time.

import { protobuf_decode, protobuf_encode } from '@snowluma/proton';
import type { OidbBase } from '@snowluma/proto-defs/oidb';
import type { Oidb0x924dReq, Oidb0x924dResp } from '@snowluma/proto-defs/oidb-actions/base';
import { invokeOidb, type OidbSender } from '../../oidb-service';

export interface GroupBlacklistPage {
    members: { userId: number; nickname: string }[];
    nextStart: number;
}

export namespace GetGroupBlacklist {
    export const command = 0x924d;
    export const subCommand = 1;

    export interface Params {
        groupId: number;
        start: number;
        count: number;
    }

    export type Deps = OidbSender;

    export const serialize = (_ctx: Deps, p: Params): Oidb0x924dReq => ({
        groupId: BigInt(p.groupId),
        count: BigInt(p.count),
        start: BigInt(p.start),
    });

    export const deserialize = (_ctx: Deps, body: Oidb0x924dResp): GroupBlacklistPage => ({
        members: (body.members ?? []).map((item) => ({
            userId: Number(item.userId ?? 0n),
            nickname: item.nickname ?? '',
        })),
        nextStart: Number(body.nextStart ?? 0n),
    });

    export const encode = (env: OidbBase<Oidb0x924dReq>): Uint8Array =>
        protobuf_encode<OidbBase<Oidb0x924dReq>>(env);

    export const decode = (bytes: Uint8Array): OidbBase<Oidb0x924dResp> =>
        protobuf_decode<OidbBase<Oidb0x924dResp>>(bytes);

    export const invoke = (deps: Deps, params: Params): Promise<GroupBlacklistPage> =>
        invokeOidb(deps, GetGroupBlacklist, params);
}
