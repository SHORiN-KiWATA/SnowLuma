import { describe, expect, it, vi } from 'vitest';
import type { SendPacketResult } from '@snowluma/common/packet-sender';

import { DeleteGroupBlacklist } from '../../../src/oidb-services/group-admin/delete-group-blacklist';
import { GetGroupBlacklist } from '../../../src/oidb-services/group-admin/get-group-blacklist';
import { env, m, s, v } from '../_pb-oracle';

function makeDeps(responseData: Buffer = Buffer.alloc(0)) {
    const r: SendPacketResult = {
        success: true,
        gotResponse: true,
        errorCode: 0,
        errorMessage: '',
        responseData,
    };
    return { sendRawPacket: vi.fn(async (_cmd: string, _body: Uint8Array) => r) };
}

const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString('hex');

describe('GetGroupBlacklist namespace', () => {
    it('sends the page size as tag 2 and the offset as tag 3', async () => {
        const deps = makeDeps();
        await GetGroupBlacklist.invoke(deps, { groupId: 12345, start: 40, count: 500 });
        const [wire, bytes] = deps.sendRawPacket.mock.calls[0]!;
        expect(wire).toBe('OidbSvcTrpcTcp.0x924d_1');
        expect(hex(bytes)).toBe(env(0x924d, 1, [...v(1, 12345), ...v(2, 500), ...v(3, 40)], false));
    });

    it('reads accounts, nicknames and the next offset', async () => {
        const body = [
            ...v(1, 12345),
            ...m(2, [...v(1, 3000000001), ...s(2, '小明')]),
            ...m(2, v(1, 10002)),
            ...v(3, 2),
        ];
        await expect(
            GetGroupBlacklist.invoke(makeDeps(Buffer.from(m(4, body))), {
                groupId: 12345,
                start: 0,
                count: 2,
            }),
        ).resolves.toEqual({
            members: [
                { userId: 3000000001, nickname: '小明' },
                { userId: 10002, nickname: '' },
            ],
            nextStart: 2,
        });
    });

    it('reads an empty list', async () => {
        await expect(
            GetGroupBlacklist.invoke(makeDeps(), { groupId: 1, start: 0, count: 500 }),
        ).resolves.toEqual({ members: [], nextStart: 0 });
    });

    it('rejects when the server refuses, e.g. for a non-admin', async () => {
        const refused = Buffer.from([...v(3, 1101), ...s(5, 'no permission')]);
        await expect(
            GetGroupBlacklist.invoke(makeDeps(refused), { groupId: 1, start: 0, count: 500 }),
        ).rejects.toThrow('no permission');
    });
});

describe('DeleteGroupBlacklist namespace', () => {
    it('sends the group and every account', async () => {
        const deps = makeDeps();
        await DeleteGroupBlacklist.invoke(deps, { groupId: 12345, userIds: [3000000001, 10002] });
        const [wire, bytes] = deps.sendRawPacket.mock.calls[0]!;
        expect(wire).toBe('OidbSvcTrpcTcp.0x924e_1');
        const decoded = DeleteGroupBlacklist.decode(bytes) as unknown as {
            command: number;
            subCommand: number;
        };
        expect([decoded.command, decoded.subCommand]).toEqual([0x924e, 1]);
        const packed = [...v(0, 3000000001).slice(1), ...v(0, 10002).slice(1)];
        const unpacked = [...v(2, 3000000001), ...v(2, 10002)];
        expect([
            env(0x924e, 1, [...v(1, 12345), ...m(2, packed)], false),
            env(0x924e, 1, [...v(1, 12345), ...unpacked], false),
        ]).toContain(hex(bytes));
    });

    it('returns the accounts that were not removed', async () => {
        const bytes = Buffer.from(m(4, [...v(1, 10002), ...v(1, 3000000001)]));
        await expect(
            DeleteGroupBlacklist.invoke(makeDeps(bytes), { groupId: 1, userIds: [10002, 10003] }),
        ).resolves.toEqual([10002, 3000000001]);
    });

    it('returns nothing when everyone was removed', async () => {
        await expect(
            DeleteGroupBlacklist.invoke(makeDeps(), { groupId: 1, userIds: [10002] }),
        ).resolves.toEqual([]);
    });
});
