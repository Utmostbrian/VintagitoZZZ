import { StrictMode } from 'react';
import { resolveObjectURL } from 'node:buffer';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DraftImage } from './DraftImage';

describe('DraftImage', () => {
  it('bajo StrictMode la vista previa del archivo elegido apunta a una URL viva', () => {
    const file = new File([new Uint8Array(10)], 'logo.webp', { type: 'image/webp' });
    render(
      <StrictMode>
        <DraftImage file={file} alt="Logo nuevo" width={164} height={70} />
      </StrictMode>,
    );
    const previewUrl = screen.getByRole('img', { name: 'Logo nuevo' }).getAttribute('src');
    expect(resolveObjectURL(previewUrl)).toBeDefined();
  });

  it('al cambiar de archivo revoca la URL anterior y al desmontar revoca la vigente', () => {
    const firstFile = new File([new Uint8Array(10)], 'logo-a.webp', { type: 'image/webp' });
    const secondFile = new File([new Uint8Array(20)], 'logo-b.webp', { type: 'image/webp' });
    const { rerender, unmount } = render(<DraftImage file={firstFile} alt="Logo nuevo" width={164} height={70} />);
    const firstUrl = screen.getByRole('img', { name: 'Logo nuevo' }).getAttribute('src');

    rerender(<DraftImage file={secondFile} alt="Logo nuevo" width={164} height={70} />);
    const secondUrl = screen.getByRole('img', { name: 'Logo nuevo' }).getAttribute('src');

    expect(secondUrl).not.toBe(firstUrl);
    expect(resolveObjectURL(firstUrl)).toBeUndefined();
    expect(resolveObjectURL(secondUrl)).toBeDefined();

    unmount();
    expect(resolveObjectURL(secondUrl)).toBeUndefined();
  });
});
