import { Injectable } from '@nestjs/common';

export interface SocialPostProductClassification {
  productName: string;
  productKey: string;
  searchTokens: string[];
  source: 'payload' | 'content';
}

interface Candidate {
  value: string;
  score: number;
}

@Injectable()
export class SocialPostClassifierService {
  private readonly stopWords = new Set([
    'ap',
    'bang',
    'chi',
    'chua',
    'dc',
    'deal',
    'duoc',
    'full',
    'gia',
    'giam',
    'hot',
    'link',
    'lun',
    'luon',
    'lum',
    'mn',
    'mua',
    'ngay',
    'nha',
    'nhe',
    'ne',
    'on',
    'pro',
    'qua',
    're',
    'sale',
    'san',
    'toi',
    've',
    'voucher',
    'xa',
    'hạt gạo',
  ]);

  private readonly genericProductWords = new Set([
    'ao',
    'bang',
    'bo',
    'cai',
    'combo',
    'den',
    'dien',
    'dong',
    'hop',
    'kinh',
    'loai',
    'mat',
    'may',
    'mieng',
    'mua',
    'nuoc',
    'op',
    'phim',
    'san',
    'tai',
    'the',
    'tu',
  ]);

  classify(input: {
    content?: string;
    productName?: string;
  }): SocialPostProductClassification | null {
    const payloadName = this.cleanProductName(input.productName);
    if (payloadName) {
      return this.buildClassification(payloadName, 'payload');
    }

    const contentName = this.extractProductName(input.content || '');
    if (!contentName) return null;

    return this.buildClassification(contentName, 'content');
  }

  normalizeProductKey(value: string): string {
    return this.toAscii(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .split(/\s+/)
      .filter((token) => token && !this.stopWords.has(token))
      .join(' ')
      .slice(0, 180)
      .trim();
  }

  private buildClassification(
    productName: string,
    source: SocialPostProductClassification['source'],
  ): SocialPostProductClassification | null {
    const productKey = this.normalizeProductKey(productName);
    if (!productKey) return null;

    return {
      productName,
      productKey,
      searchTokens: this.getSearchTokens(productKey),
      source,
    };
  }

  private extractProductName(content: string): string | null {
    const body = this.removeFooter(content.replace(/\\n/g, '\n'));
    const candidates = body
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 8)
      .map((line) => this.toCandidate(line))
      .filter((candidate): candidate is Candidate => !!candidate);

    candidates.sort((a, b) => b.score - a.score);
    return candidates[0]?.value || null;
  }

  private toCandidate(line: string): Candidate | null {
    if (/^(?:[-–—\s]*)?(?:lum|lụm|link|mua|san|săn)\b/i.test(line)) {
      return null;
    }

    const cleaned = this.cleanProductName(line);
    if (!cleaned) return null;

    const tokens = this.normalizeProductKey(cleaned)
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return null;

    let score = tokens.length * 2;
    score += tokens.filter((token) => /\d/.test(token)).length * 5;
    score += tokens.filter((token) => token.length >= 5).length;
    score -= cleaned.length > 120 ? 4 : 0;

    return { value: cleaned, score };
  }

  private cleanProductName(value?: string): string | null {
    if (!value) return null;

    const cleaned = value
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(
        /\b\d+(?:[.,]\d+)?\s*(?:k|K|d|đ|vnd|₫|tr|trieu|triệu|ngan|ngàn|nghin|nghìn)\b/giu,
        ' ',
      )
      .replace(/\b\d+(?:[.,]\d+)?\s*%/g, ' ')
      .replace(/[^\p{L}\p{N}\s+.-]/gu, ' ')
      .replace(
        /(^|\s)(?:ap|áp|bang|bảng|chi|chỉ|chua|chưa|dc|đc|duoc|được|full|gia|giá|giam|giảm|link|lun|luon|luôn|mn|mua|ngay|nha|nhé|nhe|ne|nè|on|ổn|qua|quá|re|rẻ|sale|san|săn|toi|tới|ve|về|voucher|xa|xả|hạt gạo)(?=\s|$)/giu,
        '$1',
      )
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 3) return null;
    return cleaned.slice(0, 300);
  }

  private getSearchTokens(productKey: string): string[] {
    return productKey
      .split(/\s+/)
      .filter((token) => {
        if (this.stopWords.has(token) || this.genericProductWords.has(token)) {
          return false;
        }
        return token.length >= 5 || /\d/.test(token);
      })
      .slice(0, 5);
  }

  private removeFooter(content: string): string {
    const [main] = content.split(/\n\s*_{4,}\s*\n/);
    return (main || '').replace(/(?:⚡|👉).*$/gimu, '').trim();
  }

  private toAscii(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  }
}
