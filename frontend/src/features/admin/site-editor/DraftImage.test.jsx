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
});
