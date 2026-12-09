import { describe, expect, it } from 'vitest';
import { ELEMENT_CODECS } from '../src/event-converter/element-codecs';
import type { MessageElement } from '@snowluma/protocol/events';

describe('redbag element → OneBot segment', () => {
    it('maps the wire fields to snake_case segment data', async () => {
        const el: MessageElement = {
            type: 'redbag',
            listId: '1000044901',
            authKey: 'ak',
            title: '大吉大利',
            subtitle: '领取红包',
            senderUin: 10001,
            redType: 2,
            msgType: 6,
            templateId: 2,
            channelId: 1,
            envelopeId: 0,
            raw: 'AAAA',
        };
        const seg = await ELEMENT_CODECS.redbag!.toSegment!(el, {} as never);
        expect(seg).toEqual({
            type: 'redbag',
            data: {
                list_id: '1000044901',
                auth_key: 'ak',
                title: '大吉大利',
                subtitle: '领取红包',
                sender_id: 10001,
                red_type: 2,
                msg_type: 6,
                template_id: 2,
                channel_id: 1,
                envelope_id: 0,
                raw: 'AAAA',
            },
        });
    });

    it('is receive-only (no fromSegment)', () => {
        expect(ELEMENT_CODECS.redbag!.fromSegment).toBeUndefined();
    });
});
