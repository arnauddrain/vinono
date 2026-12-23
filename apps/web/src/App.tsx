import { Route, Switch } from 'wouter';
import { Layout } from './Layout';
import { CellarPage } from './pages/CellarPage';
import { TakeOutPage } from './pages/TakeOutPage';
import { TastingEditPage } from './pages/TastingEditPage';
import { TastingsPage } from './pages/TastingsPage';
import { WineFormPage } from './pages/WineFormPage';
import { WinePage } from './pages/WinePage';
import { PageTitle } from './ui';

export function App() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={CellarPage} />
        <Route path="/vins/nouveau" component={WineFormPage} />
        <Route path="/vins/:id/modifier" component={WineFormPage} />
        <Route path="/vins/:id/sortir" component={TakeOutPage} />
        <Route path="/vins/:id" component={WinePage} />
        <Route path="/sortir" component={TakeOutPage} />
        <Route path="/degustations" component={TastingsPage} />
        <Route path="/degustations/:id/modifier" component={TastingEditPage} />
        <Route>
          <PageTitle back="/">Page introuvable</PageTitle>
        </Route>
      </Switch>
    </Layout>
  );
}
