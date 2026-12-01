import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterForm } from '@/components/register/RegisterForm';
import { authorize } from '@/lib/access';
import { registerCharacter, type RegisterResult } from '@/lib/registration';
import { affiliations, arcs, locations, nenCategories } from './mocks/lists';

vi.mock('@/lib/access');
vi.mock('@/lib/registration');

const lists = { locations, affiliations, arcs, nenCategories };
const token = 'b'.repeat(64);
const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function setup() {
  const user = userEvent.setup();
  render(<RegisterForm lists={lists} />);
  return user;
}

function nameField() {
  return screen.getByRole('textbox', { name: 'Nome' });
}

function submitButton() {
  return screen.getByRole('button', { name: 'Cadastrar hunter' });
}

function deferredResult() {
  let resolve: (result: RegisterResult) => void = () => undefined;
  const promise = new Promise<RegisterResult>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function sentForm(call = 0) {
  return vi.mocked(registerCharacter).mock.calls[call][0];
}

describe('RegisterForm', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:preview'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('shows a field error when the user leaves a required field empty', async () => {
    const user = setup();

    await user.click(nameField());
    await user.tab();

    expect(await screen.findByText('Informe o nome')).toBeDefined();
    expect(nameField().getAttribute('aria-invalid')).toBe('true');
  });

  it('blocks an invalid submit and focuses the summary of all errors', async () => {
    const user = setup();
    await user.click(
      screen.getByRole('button', { name: 'Adicionar habilidade' }),
    );

    await user.click(submitButton());

    const summary = await screen.findByRole('alert', {
      name: '3 campos precisam de atenção',
    });
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(
      within(summary)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Nome', 'Nome · habilidade 1', 'Descrição · habilidade 1']);
    expect(registerCharacter).not.toHaveBeenCalled();
  });

  it('lets only one Nen category be Principal', async () => {
    const user = setup();
    await user.click(screen.getByRole('checkbox', { name: 'Intensificação' }));
    await user.click(screen.getByRole('checkbox', { name: 'Transmutação' }));
    const first = screen.getByRole('group', {
      name: 'Papel de Intensificação',
    });
    const second = screen.getByRole('group', { name: 'Papel de Transmutação' });

    expect(
      (
        within(first).getByRole('radio', {
          name: 'Secundária',
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);

    await user.click(within(first).getByRole('radio', { name: 'Principal' }));
    expect(
      (
        within(second).getByRole('radio', {
          name: 'Principal',
        }) as HTMLInputElement
      ).disabled,
    ).toBe(true);

    await user.click(within(first).getByRole('radio', { name: 'Secundária' }));
    expect(
      (
        within(second).getByRole('radio', {
          name: 'Principal',
        }) as HTMLInputElement
      ).disabled,
    ).toBe(false);
  });

  it('keeps the Nen values of an ability while "É de Nen" is unchecked', async () => {
    const user = setup();
    await user.click(
      screen.getByRole('button', { name: 'Adicionar habilidade' }),
    );
    const ability = screen.getByRole('group', { name: 'Habilidade 1' });
    const isNen = within(ability).getByRole('checkbox', { name: 'É de Nen' });

    await user.click(isNen);
    await user.type(
      within(ability).getByRole('spinbutton', {
        name: 'Custo de aura · 1 a 5',
      }),
      '3',
    );
    await user.click(isNen);
    expect(within(ability).queryByRole('spinbutton')).toBeNull();
    await user.click(isNen);

    expect(
      (within(ability).getByRole('spinbutton') as HTMLInputElement).value,
    ).toBe('3');
  });

  it('checks the aura cost as a number, in Portuguese', async () => {
    const user = setup();
    await user.click(
      screen.getByRole('button', { name: 'Adicionar habilidade' }),
    );
    const ability = screen.getByRole('group', { name: 'Habilidade 1' });
    await user.click(
      within(ability).getByRole('checkbox', { name: 'É de Nen' }),
    );
    const auraCost = within(ability).getByRole('spinbutton');

    await user.type(auraCost, '7');
    await user.tab();
    expect(await screen.findByText('Use um valor de 1 a 5')).toBeDefined();

    await user.clear(auraCost);
    await user.type(auraCost, '3');
    expect(screen.queryByText('Use um valor de 1 a 5')).toBeNull();
    expect(screen.queryByText(/Invalid input/)).toBeNull();
  });

  it('clears "Conjurado por" with a notice when the chosen ability is removed', async () => {
    const user = setup();
    await user.click(
      screen.getByRole('button', { name: 'Adicionar habilidade' }),
    );
    const ability = screen.getByRole('group', { name: 'Habilidade 1' });
    await user.type(
      within(ability).getByRole('textbox', { name: 'Nome' }),
      'Palhaço Maluco',
    );
    await user.click(
      within(ability).getByRole('checkbox', { name: 'É de Nen' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Adicionar equipamento' }),
    );
    const item = screen.getByRole('group', { name: 'Equipamento 1' });
    const conjurer = within(item).getByRole('combobox', {
      name: 'Conjurado por',
    }) as HTMLSelectElement;
    expect(conjurer.disabled).toBe(true);
    await user.click(within(item).getByRole('checkbox', { name: 'É de Nen' }));
    await user.selectOptions(conjurer, 'Palhaço Maluco');

    await user.click(
      screen.getByRole('button', { name: 'Remover habilidade 1' }),
    );

    expect(conjurer.value).toBe('');
    expect(
      within(item).getByText('A habilidade escolhida saiu da lista'),
    ).toBeDefined();
  });

  it('refuses an oversized or disguised portrait before sending', async () => {
    const user = setup();
    const input = screen.getByLabelText('Retrato');
    const oversized = new File(
      [new Uint8Array([0xff, 0xd8, 0xff]), new Uint8Array(3 * 1024 * 1024)],
      'kite.jpg',
      { type: 'image/jpeg' },
    );

    await user.upload(input, oversized);
    expect(
      await screen.findByText('Use JPEG, PNG ou WebP até 2 MB'),
    ).toBeDefined();
    expect(screen.getByText('kite.jpg · 3 MB')).toBeDefined();

    await user.upload(
      input,
      new File(['plain text'], 'fake.png', { type: 'image/png' }),
    );
    expect(await screen.findByText(/fake\.png · 1 KB/)).toBeDefined();
    expect(screen.getByText('Use JPEG, PNG ou WebP até 2 MB')).toBeDefined();

    await user.upload(
      input,
      new File([new Uint8Array(pngBytes)], 'kite.png', { type: 'image/png' }),
    );
    expect(
      await screen.findByRole('img', { name: 'Prévia do retrato' }),
    ).toBeDefined();
    expect(screen.queryByText('Use JPEG, PNG ou WebP até 2 MB')).toBeNull();
  });

  it('puts the API conflicts on their fields until the user edits them', async () => {
    vi.mocked(registerCharacter).mockResolvedValue({
      status: 'invalid',
      fields: { firstName: 'Já existe um hunter com esse nome' },
    });
    const user = setup();
    await user.type(nameField(), 'Gon');

    await user.click(submitButton());

    const summary = await screen.findByRole('alert', {
      name: '1 campo precisa de atenção',
    });
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(JSON.parse(String(sentForm().get('data'))).firstName).toBe('Gon');
    expect(within(summary).getByRole('link', { name: 'Nome' })).toBeDefined();
    expect(screen.getByText('Já existe um hunter com esse nome')).toBeDefined();

    await user.type(nameField(), 'z');

    expect(screen.queryByText('Já existe um hunter com esse nome')).toBeNull();
  });

  it('drops the server errors of a list and keeps untouched fields quiet when an entry is removed', async () => {
    vi.mocked(registerCharacter).mockResolvedValue({
      status: 'invalid',
      fields: { 'abilities.0.name': 'Já existe uma habilidade com esse nome' },
    });
    const user = setup();
    await user.type(nameField(), 'Kite');
    const addAbility = screen.getByRole('button', {
      name: 'Adicionar habilidade',
    });
    await user.click(addAbility);
    await user.click(addAbility);
    for (const [position, name] of [
      [1, 'Ten'],
      [2, 'Nova'],
    ] as const) {
      const ability = screen.getByRole('group', {
        name: `Habilidade ${position}`,
      });
      await user.type(
        within(ability).getByRole('textbox', { name: 'Nome' }),
        name,
      );
      await user.type(
        within(ability).getByRole('textbox', { name: 'Descrição' }),
        'Algo',
      );
    }
    await user.click(submitButton());
    expect(
      await screen.findByText('Já existe uma habilidade com esse nome'),
    ).toBeDefined();

    await user.click(
      screen.getByRole('button', { name: 'Remover habilidade 1' }),
    );

    expect(
      screen.queryByText('Já existe uma habilidade com esse nome'),
    ).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps an untouched ability quiet after removing a visited one', async () => {
    const user = setup();
    const addAbility = screen.getByRole('button', {
      name: 'Adicionar habilidade',
    });
    await user.click(addAbility);
    await user.click(addAbility);
    await user.click(
      within(screen.getByRole('group', { name: 'Habilidade 1' })).getByRole(
        'textbox',
        { name: 'Nome' },
      ),
    );
    await user.tab();
    expect(
      await screen.findByText('Informe o nome da habilidade'),
    ).toBeDefined();

    await user.click(
      screen.getByRole('button', { name: 'Remover habilidade 1' }),
    );

    expect(screen.queryByText('Informe o nome da habilidade')).toBeNull();
  });

  it('asks for the token after a refusal and resends the same data with the portrait', async () => {
    const resend = deferredResult();
    vi.mocked(registerCharacter)
      .mockResolvedValueOnce({ status: 'unauthorized' })
      .mockReturnValueOnce(resend.promise);
    vi.mocked(authorize).mockResolvedValue({ accepted: true, error: null });
    const user = setup();
    await user.type(nameField(), 'Kite');
    const portrait = new File([new Uint8Array(pngBytes)], 'kite.png', {
      type: 'image/png',
    });
    await user.upload(screen.getByLabelText('Retrato'), portrait);

    await user.click(submitButton());

    expect(
      await screen.findByRole('heading', { name: 'O token foi recusado' }),
    ).toBeDefined();
    const tokenField = screen.getByLabelText('Token de registrador');
    await waitFor(() => expect(document.activeElement).toBe(tokenField));
    expect(screen.getByText('Token inválido no último envio.')).toBeDefined();

    await user.type(tokenField, token);
    await user.click(submitButton());

    await waitFor(() => expect(registerCharacter).toHaveBeenCalledTimes(2));
    expect(vi.mocked(authorize).mock.calls[0][1].get('token')).toBe(token);
    expect(sentForm(1).get('data')).toBe(sentForm(0).get('data'));
    expect(sentForm(1).get('portrait')).toBe(portrait);
    expect(screen.queryByLabelText('Token de registrador')).toBeNull();
    resend.resolve({ status: 'failed' });
    expect(await screen.findByText('Tente enviar de novo')).toBeDefined();
  });

  it('keeps the token field with the message when the new token is refused', async () => {
    vi.mocked(registerCharacter).mockResolvedValue({ status: 'unauthorized' });
    vi.mocked(authorize).mockResolvedValue({
      accepted: false,
      error: 'Token inválido',
    });
    const user = setup();
    await user.type(nameField(), 'Kite');
    await user.click(submitButton());
    await user.type(await screen.findByLabelText('Token de registrador'), 'x');

    await user.click(submitButton());

    expect(await screen.findByText('Token inválido')).toBeDefined();
    expect(registerCharacter).toHaveBeenCalledTimes(1);
  });

  it('shows the general notice and keeps the data when saving fails', async () => {
    vi.mocked(registerCharacter).mockResolvedValue({ status: 'failed' });
    const user = setup();
    await user.type(nameField(), 'Kite');

    await user.click(submitButton());

    expect(
      await screen.findByRole('heading', {
        name: 'Não foi possível salvar agora. Tente de novo.',
      }),
    ).toBeDefined();
    expect(
      screen.getByRole('heading', { name: 'Tente enviar de novo' }),
    ).toBeDefined();
    expect((nameField() as HTMLInputElement).value).toBe('Kite');
  });

  it('locks the form while sending', async () => {
    const pending = deferredResult();
    vi.mocked(registerCharacter).mockReturnValue(pending.promise);
    const user = setup();
    await user.type(nameField(), 'Kite');

    await user.click(submitButton());

    const sending = await screen.findByRole('button', { name: 'Enviando…' });
    expect((sending as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toContain(
      'Enviando cadastro…',
    );
    expect(
      (
        screen.getByRole('group', {
          name: 'Dados do hunter',
        }) as HTMLFieldSetElement
      ).disabled,
    ).toBe(true);
    pending.resolve({ status: 'failed' });
    expect(await screen.findByText('Tente enviar de novo')).toBeDefined();
  });
});
