'use client';

import { Form, Formik, useFormikContext } from 'formik';
import { unstable_rethrow } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type RefObject,
} from 'react';
import { authorize } from '@/lib/access';
import {
  emptyRegisterFormValues,
  formValuesToCharacterPayload,
  type RegisterFormValues,
} from '@/lib/registerForm';
import {
  apiFieldErrorsToFormikErrors,
  formikErrorsToSummaryItems,
  formikErrorsWithoutPath,
  mergeFormikErrors,
  pathSection,
  zodIssuesToFormikErrors,
  type RegisterFormErrors,
  type RegisterSectionId,
} from '@/lib/registerFormErrors';
import { createRegisterFormSchema } from '@/lib/registerFormSchema';
import { registerCharacter } from '@/lib/registration';
import { AbilitiesSection } from './AbilitiesSection';
import { AffiliationsSection } from './AffiliationsSection';
import { ArcsSection } from './ArcsSection';
import { ErrorSummary } from './ErrorSummary';
import { FormNotice, SendingNotice } from './FormNotice';
import { IdentitySection } from './IdentitySection';
import { ItemsSection } from './ItemsSection';
import { NenSection } from './NenSection';
import { RegisterFormContext, type RegisterLists } from './registerFormContext';
import { SectionIndex } from './SectionIndex';
import { SubmitBar, type SubmitBarState } from './SubmitBar';

type Outcome = 'idle' | 'unauthorized' | 'failed';

const rejectedTokenMessage = 'Token inválido no último envio.';

function completedSections(
  values: RegisterFormValues,
): Partial<Record<RegisterSectionId, boolean>> {
  return {
    identity: values.firstName.trim() !== '',
    nen: values.nenAffinities.some((affinity) => affinity.affinityType !== ''),
    affiliations: values.affiliations.length > 0,
    arcs: values.arcIds.length > 0,
    abilities: values.abilities.length > 0,
    items: values.items.length > 0,
  };
}

type RegisterFormBodyProps = {
  serverErrors: RegisterFormErrors;
  outcome: Outcome;
  sending: boolean;
  showToken: boolean;
  tokenError: string | null;
  tokenRef: RefObject<HTMLInputElement | null>;
  clearServerError: (path: string) => void;
  lists: RegisterLists;
};

function RegisterFormBody({
  serverErrors,
  outcome,
  sending,
  showToken,
  tokenError,
  tokenRef,
  clearServerError,
  lists,
}: RegisterFormBodyProps) {
  const { values, errors, submitCount, isSubmitting, isValidating } =
    useFormikContext<RegisterFormValues>();
  const summaryRef = useRef<HTMLDivElement>(null);
  const handledSubmitCount = useRef(0);
  const submitted = submitCount > 0;
  const mergedErrors = useMemo(
    () => mergeFormikErrors(errors, serverErrors),
    [errors, serverErrors],
  );
  const summaryItems = useMemo(
    () => formikErrorsToSummaryItems(mergedErrors),
    [mergedErrors],
  );
  const errorCounts = useMemo(() => {
    const counts: Partial<Record<RegisterSectionId, number>> = {};
    summaryItems.forEach((item) => {
      const section = pathSection(item.path);
      counts[section] = (counts[section] ?? 0) + 1;
    });
    return counts;
  }, [summaryItems]);
  const completed = completedSections(values);
  const hasErrors = summaryItems.length > 0;

  useEffect(() => {
    if (
      submitCount > handledSubmitCount.current &&
      !isSubmitting &&
      !isValidating &&
      !sending
    ) {
      handledSubmitCount.current = submitCount;
      if (hasErrors) {
        summaryRef.current?.focus();
      }
    }
  }, [submitCount, isSubmitting, isValidating, sending, hasErrors]);

  const context = useMemo(
    () => ({ lists, errors: mergedErrors, submitted, clearServerError }),
    [lists, mergedErrors, submitted, clearServerError],
  );
  const barState: SubmitBarState = sending ? 'sending' : outcome;

  return (
    <RegisterFormContext value={context}>
      <Form noValidate aria-label="Cadastro de hunter" className="contents">
        {submitted && hasErrors && !sending && (
          <ErrorSummary ref={summaryRef} items={summaryItems} />
        )}
        {!sending && outcome === 'unauthorized' && (
          <FormNotice
            title="O token foi recusado"
            text="Seus dados continuam aqui. Informe o token de novo no envio, no fim do formulário."
          />
        )}
        {!sending && outcome === 'failed' && (
          <FormNotice
            title="Não foi possível salvar agora. Tente de novo."
            text="Seus dados foram mantidos. Nada foi cadastrado ainda."
          />
        )}
        {sending && <SendingNotice />}
        <div className="grid items-start gap-8 desktop:grid-cols-[14.5rem_minmax(0,1fr)]">
          <SectionIndex
            errorCounts={submitted ? errorCounts : null}
            completed={{
              identity: completed.identity && !errorCounts.identity,
              nen: completed.nen && !errorCounts.nen,
              affiliations: completed.affiliations && !errorCounts.affiliations,
              arcs: completed.arcs && !errorCounts.arcs,
              abilities: completed.abilities && !errorCounts.abilities,
              items: completed.items && !errorCounts.items,
            }}
          />
          <div className="flex min-w-0 flex-col gap-6">
            <fieldset
              disabled={sending}
              className="flex min-w-0 flex-col gap-6 disabled:opacity-55"
            >
              <legend className="sr-only">Dados do hunter</legend>
              <IdentitySection />
              <NenSection />
              <AffiliationsSection />
              <ArcsSection />
              <AbilitiesSection />
              <ItemsSection />
            </fieldset>
            <SubmitBar
              state={barState}
              showToken={showToken}
              tokenError={tokenError}
              tokenRef={tokenRef}
            />
          </div>
        </div>
      </Form>
    </RegisterFormContext>
  );
}

export function RegisterForm({ lists }: { lists: RegisterLists }) {
  const schema = useMemo(
    () => createRegisterFormSchema(lists.arcs),
    [lists.arcs],
  );
  const initialValues = useMemo(
    () => emptyRegisterFormValues(lists.nenCategories),
    [lists.nenCategories],
  );
  const [serverErrors, setServerErrors] = useState<RegisterFormErrors>({});
  const [outcome, setOutcome] = useState<Outcome>('idle');
  const [showToken, setShowToken] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [tokenFocusRequest, setTokenFocusRequest] = useState(0);
  const [isPending, startTransition] = useTransition();
  const tokenRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tokenFocusRequest > 0) {
      tokenRef.current?.focus();
    }
  }, [tokenFocusRequest]);

  const clearServerError = useCallback((path: string) => {
    setServerErrors((current) => formikErrorsWithoutPath(current, path));
  }, []);

  async function send(values: RegisterFormValues) {
    setServerErrors({});
    setOutcome((current) => (current === 'failed' ? 'idle' : current));

    if (showToken) {
      const tokenData = new FormData();
      tokenData.set('token', tokenRef.current?.value ?? '');
      const access = await authorize(
        { accepted: false, error: null },
        tokenData,
      );
      if (!access.accepted) {
        setTokenError(access.error);
        setTokenFocusRequest((count) => count + 1);
        return;
      }
      setShowToken(false);
      setTokenError(null);
    }

    const formData = new FormData();
    formData.set('data', JSON.stringify(formValuesToCharacterPayload(values)));
    if (values.portrait) {
      formData.set('portrait', values.portrait.file);
    }
    const result = await registerCharacter(formData);

    if (result.status === 'invalid') {
      if ('data' in result.fields) {
        setOutcome('failed');
        return;
      }
      setOutcome('idle');
      setServerErrors(apiFieldErrorsToFormikErrors(result.fields));
    } else if (result.status === 'unauthorized') {
      setOutcome('unauthorized');
      setShowToken(true);
      setTokenError(rejectedTokenMessage);
      setTokenFocusRequest((count) => count + 1);
    } else {
      setOutcome('failed');
    }
  }

  function submit(values: RegisterFormValues) {
    return new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          await send(values);
        } catch (error) {
          unstable_rethrow(error);
          console.error('Character registration failed', error);
          setOutcome('failed');
        } finally {
          resolve();
        }
      });
    });
  }

  return (
    <Formik
      initialValues={initialValues}
      validate={(values) =>
        zodIssuesToFormikErrors(schema.safeParse(values).error?.issues ?? [])
      }
      onSubmit={submit}
    >
      {() => (
        <RegisterFormBody
          serverErrors={serverErrors}
          outcome={outcome}
          sending={isPending}
          showToken={showToken}
          tokenError={tokenError}
          tokenRef={tokenRef}
          clearServerError={clearServerError}
          lists={lists}
        />
      )}
    </Formik>
  );
}
