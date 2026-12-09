import { describe, expect, it } from 'vitest';
import { protobuf_decode, protobuf_encode } from '@snowluma/proton';
import { assertValidMessageElement } from '../../src/element-manifest';
import { decodeRichBody } from '../../src/msg-push/rich-body-decoder';
import type { QQWalletAioBody } from '@snowluma/proto-defs/element';
import type { MessageBody } from '@snowluma/proto-defs/message';

const aioBody: QQWalletAioBody = {
    sendUin: 10001n,
    sender: { title: '恭喜发财', subtitle: '查看红包' },
    receiver: { title: '大吉大利', subtitle: '领取红包' },
    channelId: 1,
    templateId: 2,
    redType: 2,
    billno: '10000449012345678901234567890',
    authkey: 'abcdef0123456789',
    msgType: 6,
    envelopeId: 0,
    name: 'QQ红包',
};

function walletBody(body: QQWalletAioBody, extra: object[] = []): MessageBody {
    return {
        richText: {
            elems: [{ qqWalletMsg: { aioBody: body } } as never, ...(extra as never[])],
        },
    };
}

describe('decodeRichBody / QQ 红包 redbag (Elem 24)', () => {
    it('decodes listId, authKey, envelope text and wire numbers', () => {
        const out = decodeRichBody(walletBody(aioBody), true);
        expect(out).toHaveLength(1);
        const [el] = out;
        expect(el).toMatchObject({
            type: 'redbag',
            listId: '10000449012345678901234567890',
            authKey: 'abcdef0123456789',
            title: '大吉大利',
            subtitle: '领取红包',
            senderUin: 10001,
            redType: 2,
            msgType: 6,
            templateId: 2,
            channelId: 1,
            envelopeId: 0,
        });
        // raw round-trips the whole aio body for a later grab request.
        const raw = protobuf_decode<QQWalletAioBody>(Buffer.from(el.raw as string, 'base64'));
        expect(raw.billno).toBe(aioBody.billno);
        expect(raw.authkey).toBe(aioBody.authkey);
    });

    it('survives the wire round trip through MessageBody', () => {
        const wire = protobuf_encode<MessageBody>(walletBody(aioBody));
        const out = decodeRichBody(protobuf_decode<MessageBody>(wire), false);
        expect(out[0]).toMatchObject({ type: 'redbag', listId: aioBody.billno, redType: 2 });
    });

    it('omits wire fields that decode as null (real pushes leave sender/envelopeId unset)', () => {
        const out = decodeRichBody(
            walletBody({
                ...aioBody,
                sendUin: 0n,
                sender: null,
                envelopeId: null,
                name: null,
            } as unknown as QQWalletAioBody),
            true,
        );
        expect(out[0]).not.toHaveProperty('envelopeId');
        expect(out[0]).not.toHaveProperty('senderUin');
        expect(out[0]).toMatchObject({ type: 'redbag', title: '大吉大利', redType: 2 });
        expect(() => assertValidMessageElement(out[0])).not.toThrow();
    });

    it('falls back to the sender-side title when the receiver side is empty', () => {
        const out = decodeRichBody(walletBody({ ...aioBody, receiver: {} }), true);
        expect(out[0]).toMatchObject({ type: 'redbag', title: '恭喜发财', subtitle: '查看红包' });
    });

    it('drops the compatibility text sibling after a successful decode', () => {
        const out = decodeRichBody(
            walletBody(aioBody, [{ text: { str: '[QQ红包]请使用新版手机QQ查收红包。' } }]),
            true,
        );
        expect(out.map((e) => e.type)).toEqual(['redbag']);
    });

    it('ignores a wallet element without a listid and keeps the fallback text', () => {
        const out = decodeRichBody(
            walletBody({ ...aioBody, billno: '' }, [{ text: { str: '[QQ红包]' } }]),
            true,
        );
        expect(out).toEqual([{ type: 'text', text: '[QQ红包]' }]);
    });
});
