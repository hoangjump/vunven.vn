import { SocialPostClassifierService } from './social-post-classifier.service';

describe('SocialPostClassifierService', () => {
  const service = new SocialPostClassifierService();

  it('normalizes Fonex deal variants to the same product key', () => {
    const first = service.classify({
      content:
        'Chưa tới 200K kính mắt Fonex xả 27% hạt gạo quá rẻ lun mn https://vunven.vn/s/n1DWs3g',
    });
    const second = service.classify({
      content:
        'Chỉ 188K/kính mắt Fonex áp dc 27% hạt gạo nha https://vunven.vn/s/jirTROZ',
    });

    expect(first?.productKey).toBe('kinh mat fonex');
    expect(second?.productKey).toBe(first?.productKey);
    expect(first?.searchTokens).toContain('fonex');
  });

  it('picks the product line from a multiline WUKONG post', () => {
    const result = service.classify({
      content: [
        'Bảng PRO WUKONG về giá ổn áp nè',
        '',
        '🎉 Lingbao K87 pro WUKONG áp full hạt gạo',
        '- chỉ 655k',
        'lụm 👉 https://vunven.vn/s/CaVf9mF',
      ].join('\n'),
    });

    expect(result?.productName).toBe('Lingbao K87 pro WUKONG');
    expect(result?.productKey).toBe('lingbao k87 wukong');
    expect(result?.searchTokens).toEqual(['lingbao', 'k87', 'wukong']);
  });

  it('prefers explicit webhook productName when provided', () => {
    const result = service.classify({
      productName: 'Wukong K87',
      content: 'Noisy content 99K https://vunven.vn/s/test',
    });

    expect(result?.source).toBe('payload');
    expect(result?.productKey).toBe('wukong k87');
  });
});
