import { describe, expect, it } from 'vitest'
import { cleanText, parseElevenSt, shopQuery } from '../shop'

const xml = `<?xml version="1.0" encoding="EUC-KR"?>
<ProductSearchResponse><Request><Arguments/></Request><Products><TotalCount>2</TotalCount>
<Product><ProductCode>1</ProductCode><ProductName><![CDATA[합성 엔진오일 5W-30 &amp; 필터]]></ProductName><ProductPrice>30000</ProductPrice><SalePrice>28900</SalePrice>
<ProductImage><![CDATA[http://cdn.011st.com/a.jpg]]></ProductImage><DetailPageUrl><![CDATA[http://www.11st.co.kr/products/1]]></DetailPageUrl><Seller><![CDATA[판매처 A]]></Seller></Product>
<Product><ProductCode>2</ProductCode><ProductName><![CDATA[엔진오일 1L]]></ProductName><ProductPrice>8900</ProductPrice><SalePrice></SalePrice>
<ProductImage>http://cdn.011st.com/b.jpg</ProductImage><DetailPageUrl>http://www.11st.co.kr/products/2</DetailPageUrl><Seller>판매처 B</Seller></Product>
</Products></ProductSearchResponse>`

describe('11번가 상품검색 정리', () => {
  it('태그 제거 · 엔티티 복원 · 공백 정리', () => {
    expect(cleanText('<b>엔진오일</b> &quot;5W-30&quot; &amp; 필터 &lt;4L&gt;  &#39;세트&#39;')).toBe(`엔진오일 "5W-30" & 필터 <4L> '세트'`)
  })

  it('상품 → 낮은 가격순, 할인가 우선, https, 엔티티 복원', () => {
    expect(parseElevenSt(xml)).toEqual([
      { id: '2', title: '엔진오일 1L', url: 'https://www.11st.co.kr/products/2', image: 'https://cdn.011st.com/b.jpg', price: '8,900원', mall: '판매처 B' },
      { id: '1', title: '합성 엔진오일 5W-30 & 필터', url: 'https://www.11st.co.kr/products/1', image: 'https://cdn.011st.com/a.jpg', price: '28,900원', mall: '판매처 A' },
    ])
  })

  it('결과 없음은 빈 목록, 형식이 틀리면 null', () => {
    expect(parseElevenSt('<ProductSearchResponse><Products><TotalCount>0</TotalCount></Products></ProductSearchResponse>')).toEqual([])
    expect(parseElevenSt('<html>error</html>')).toBeNull()
  })

  it('검색어: 차종 + 쇼핑 키워드, 50자로', () => {
    expect(shopQuery('엔진오일', '아반떼 CN7')).toBe('아반떼 CN7 엔진오일')
    expect(shopQuery('엔진오일', null)).toBe('엔진오일')
    expect(shopQuery('가'.repeat(60), null)).toHaveLength(50)
  })
})
