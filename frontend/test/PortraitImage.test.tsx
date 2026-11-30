import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PortraitImage } from '@/components/PortraitImage';

const src = '/api/hunters/3/portrait';
const alt = 'Retrato de Kurapika';

describe('PortraitImage', () => {
  it('marks the frame busy until the image loads', async () => {
    render(<PortraitImage src={src} alt={alt} sizes="1px" />);
    const image = screen.getByRole('img', { name: alt });

    expect(image.parentElement?.getAttribute('aria-busy')).toBe('true');

    fireEvent.load(image);

    await waitFor(() =>
      expect(image.parentElement?.hasAttribute('aria-busy')).toBe(false),
    );
  });

  it('swaps a failed image for the unavailable placeholder', () => {
    render(<PortraitImage src={src} alt={alt} sizes="1px" />);

    fireEvent.error(screen.getByRole('img', { name: alt }));

    expect(screen.queryByRole('img', { name: alt })).toBeNull();
    screen.getByRole('img', { name: `${alt}: imagem indisponível` });
  });

  it('starts on the placeholder without a source', () => {
    render(<PortraitImage src={null} alt={alt} sizes="1px" />);

    screen.getByRole('img', { name: `${alt}: imagem indisponível` });
  });

  it('keeps a decorative placeholder away from screen readers', () => {
    render(<PortraitImage src={null} alt="" sizes="1px" />);

    expect(screen.queryByRole('img')).toBeNull();
    expect(
      screen.getByText('Imagem indisponível').closest('[aria-hidden="true"]'),
    ).not.toBeNull();
  });
});
