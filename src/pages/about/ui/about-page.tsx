import { texts } from '@/shared/i18n';
import { PageTitle } from '@/shared/ui';

export function AboutPage() {
  return (
    <article className="flex max-w-2xl flex-col gap-8 py-6">
      <PageTitle>{texts.about.title}</PageTitle>
      <h1>{texts.about.title}</h1>
      {texts.about.sections.map(({ title, body }) => (
        <section key={title} className="flex flex-col gap-2">
          <h2>{title}</h2>
          {body.map((paragraph) => (
            <p key={paragraph} className="break-words">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
