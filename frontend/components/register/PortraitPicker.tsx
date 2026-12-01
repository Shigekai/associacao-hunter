'use client';

import clsx from 'clsx';
import { useField } from 'formik';
import { Upload } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { buttonClassName } from '@/components/Button';
import {
  formatFileSize,
  isAcceptedPortrait,
  portraitAccept,
  readPortraitFile,
  type PortraitValue,
} from '@/lib/portraitFile';
import { fieldId } from '@/lib/registerFormErrors';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';
import { describedBy } from './formControl';
import { useFieldError, useRegisterForm } from './registerFormContext';

const name = 'portrait';

const frameClassName =
  'flex h-55 flex-col items-center justify-center gap-2 rounded-[10px] p-3 text-center desktop:h-58';

const smallButtonClassName = buttonClassName({
  variant: 'outline',
  size: 'xs',
  className: 'flex-1',
});

function usePortraitPreview() {
  const previewRef = useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }
    },
    [],
  );

  function showPreview(portrait: PortraitValue | null) {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
    }
    previewRef.current =
      portrait && isAcceptedPortrait(portrait)
        ? URL.createObjectURL(portrait.file)
        : null;
    setPreviewUrl(previewRef.current);
  }

  return { previewUrl, showPreview };
}

export function PortraitPicker() {
  const [field, meta, helpers] = useField<PortraitValue | null>(name);
  const { clearServerError } = useRegisterForm();
  const error = useFieldError(name, meta.touched);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { previewUrl, showPreview } = usePortraitPreview();
  const id = fieldId(name);
  const labelId = `${id}-label`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const portrait = field.value;
  const accepted = portrait !== null && isAcceptedPortrait(portrait);

  async function choose(file: File | undefined) {
    if (!file) {
      return;
    }
    clearServerError(name);
    const portrait = await readPortraitFile(file);
    showPreview(portrait);
    await helpers.setTouched(true, false);
    await helpers.setValue(portrait);
  }

  async function remove() {
    clearServerError(name);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    showPreview(null);
    await helpers.setValue(null);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    void choose(event.dataTransfer.files[0]);
  }

  const fileDetails = portrait
    ? `${portrait.file.name} · ${formatFileSize(portrait.file.size)}`
    : null;
  const input = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept={portraitAccept}
      aria-labelledby={labelId}
      aria-describedby={describedBy(helpId, error && errorId)}
      aria-invalid={error ? true : undefined}
      onChange={(event) => {
        void choose(event.target.files?.[0]);
        event.target.value = '';
      }}
      className="sr-only"
    />
  );

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel id={labelId}>Retrato</FieldLabel>
      {accepted ? (
        <>
          <div className="relative h-55 overflow-hidden rounded-[10px] border border-line desktop:h-58">
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Prévia do retrato"
                className="size-full object-cover"
              />
            )}
          </div>
          <span className="font-mono text-label-sm break-all text-ink-muted">
            {fileDetails}
          </span>
          <div className="flex gap-2">
            <label
              className={clsx(
                smallButtonClassName,
                'relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink-subtle',
              )}
            >
              {input}
              Trocar
            </label>
            <button
              type="button"
              aria-label="Remover retrato"
              onClick={() => void remove()}
              className={smallButtonClassName}
            >
              Remover
            </button>
          </div>
        </>
      ) : (
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={clsx(
            frameClassName,
            'cursor-pointer halftone has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink-subtle',
            error
              ? 'border-[1.5px] border-accent ring-1 ring-accent'
              : 'border-[1.5px] border-dashed hover:border-ink',
            !error && (dragging ? 'border-ink' : 'border-on-ink-subtle'),
          )}
        >
          {input}
          <Upload
            size={22}
            aria-hidden
            className={error ? 'text-accent' : 'text-ink'}
          />
          {portrait ? (
            <>
              <span className="bg-white px-1.5 py-0.5 font-mono text-label-sm break-all">
                {fileDetails}
              </span>
              <span className="bg-white px-1.5 py-0.5 text-note font-bold">
                Escolher outra
              </span>
            </>
          ) : (
            <>
              <span className="bg-white px-1.5 py-0.5 text-body-sm font-bold">
                Escolher imagem
              </span>
              <span className="bg-white px-1.5 py-0.5 text-data text-ink-muted">
                ou arraste até aqui
              </span>
            </>
          )}
        </label>
      )}
      {portrait && !accepted && (
        <button
          type="button"
          aria-label="Remover retrato"
          onClick={() => void remove()}
          className={smallButtonClassName}
        >
          Remover
        </button>
      )}
      <FieldError id={errorId} message={error} />
      <span
        id={helpId}
        className="font-mono text-caption leading-snug text-ink-muted uppercase"
      >
        Opcional · JPEG, PNG ou WebP até 2 MB
      </span>
    </div>
  );
}
