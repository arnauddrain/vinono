import { useEffect, useState } from 'react';
import { Route, Switch } from 'wouter';
import { UNAUTHORIZED_EVENT } from './api';
import { Layout } from './Layout';
import { CellarPage } from './pages/CellarPage';
import { LogsPage } from './pages/LogsPage';
import { LoginPage } from './pages/LoginPage';
import { SettingsPage } from './pages/SettingsPage';
import { TakeOutPage } from './pages/TakeOutPage';
import { TastingEditPage } from './pages/TastingEditPage';
import { TastingsPage } from './pages/TastingsPage';
import { WineFormPage } from './pages/WineFormPage';
import { WinePage } from './pages/WinePage';
import { PageTitle } from './ui';

export function App() {
  const [loginRequired, setLoginRequired] = useState(false);

  useEffect(() => {
    const onUnauthorized = () => setLoginRequired(true);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  if (loginRequired) return <LoginPage />;

  return (
    <Layout>
      <Switch>
        <Route path="/" component={CellarPage} />
        <Route path="/vins/nouveau" component={WineFormPage} />
        <Route path="/vins/:id/modifier" component={WineFormPage} />
        <Route path="/vins/:id/sortir" component={TakeOutPage} />
        <Route path="/vins/:id" component={WinePage} />
        <Route path="/degustations" component={TastingsPage} />
        <Route path="/degustations/:id/modifier" component={TastingEditPage} />
        <Route path="/reglages" component={SettingsPage} />
        <Route path="/reglages/historique" component={LogsPage} />
        <Route>
          <PageTitle back="/">Page introuvable</PageTitle>
        </Route>
      </Switch>
    </Layout>
  );
}
