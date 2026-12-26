jest.mock('@/components/Header', () => () => null);

import { metadata } from '../app/layout';

describe('RootLayout Metadata', () => {
  it('should have the correct favicon and apple touch icon set', () => {
    const icons = metadata.icons as { icon?: string; apple?: string } | undefined;
    
    expect(icons).toBeDefined();
    expect(icons?.icon).toBe('/logo.jpg');
    expect(icons?.apple).toBe('/logo.jpg');
  });
});
