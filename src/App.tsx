import { useState } from 'react';
import { TopNav, type ViewId } from './components/TopNav';
import { HeroPanorama } from './components/HeroPanorama';
import { IdentityView } from './components/IdentityView';
import { MethodologyView } from './components/MethodologyView';
import { SatelliteView } from './components/SatelliteView';
import { AssistantView, type IaTab } from './components/AssistantView';
import { ReportView } from './components/ReportView';
import { CommunityView } from './components/CommunityView';
import { Footer } from './components/Footer';

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('panorama');
  const [iaTab, setIaTab] = useState<IaTab>('assistant');

  const handleNavigate = (view: ViewId, nextIaTab?: IaTab) => {
    setActiveView(view);
    if (nextIaTab) {
      setIaTab(nextIaTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#1B1E23]">
      <TopNav activeView={activeView} onNavigate={(view) => handleNavigate(view)} />

      <main className="flex-1">
        {activeView === 'panorama' && <HeroPanorama onNavigate={handleNavigate} />}
        {activeView === 'identidad' && <IdentityView onNavigate={handleNavigate} />}
        {activeView === 'metodologia' && <MethodologyView onNavigate={handleNavigate} />}
        {activeView === 'satelite' && <SatelliteView />}
        {activeView === 'ia' && <AssistantView initialTab={iaTab} />}
        {activeView === 'reportar' && <ReportView />}
        {activeView === 'comunidad' && <CommunityView />}
      </main>

      <Footer onNavigate={(view) => handleNavigate(view)} />
    </div>
  );
}
