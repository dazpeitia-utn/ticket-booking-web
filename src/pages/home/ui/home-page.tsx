import { RolePicker } from '@/features/switch-role';
import { texts } from '@/shared/i18n';
import { PageTitle } from '@/shared/ui';

export function HomePage() {
  return (
    <div className="flex flex-col gap-8 py-6">
      <PageTitle>{texts.home.title}</PageTitle>
      <div className="flex max-w-2xl flex-col gap-3">
        <h1 className="text-4xl md:text-5xl">{texts.home.title}</h1>
        <p className="text-lg text-muted-foreground">{texts.home.intro}</p>
      </div>
      <RolePicker />
    </div>
  );
}
