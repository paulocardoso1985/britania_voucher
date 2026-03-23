import React, { useEffect, useState } from 'react';
import { fetchData, fetchManagementData } from './services/api';
import Overview from './components/Overview';
import ParticipantSearch from './components/ParticipantSearch';
import ParticipantsMap from './components/ParticipantsMap';
import AuthGate from './components/AuthGate';
import Portal from './components/Portal';
import ManagementSystem from './components/ManagementSystem';
import DocumentRepository from './components/DocumentRepository';
import { RefreshCw, LayoutDashboard, LogOut, ArrowLeft, FileDown, Loader2, X, CheckCircle2, Globe, ChevronRight, Plane } from 'lucide-react';
import JSZip from 'jszip';
import Papa from 'papaparse';
import { generateInternationalVoucherBytes } from './utils/voucherGenerator';

import gruposCores from './data/grupos_cores.json';

function App() {
  const [data, setData] = useState(null);
  const [managementData, setManagementData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('portal'); // 'portal', 'rsvp', 'management'
  const [selectedCity, setSelectedCity] = useState(null);
  const [typeFilter, setTypeFilter] = useState('all');
  const [tourFilter, setTourFilter] = useState('all');
  const [allergyFilter, setAllergyFilter] = useState('all');
  const [colorFilter, setColorFilter] = useState('all');

  // Estados Geração em Massa
  const [isGeneratingMass, setIsGeneratingMass] = useState(false);
  const [massProgress, setMassProgress] = useState({ current: 0, total: 0 });
  const [showMassModal, setShowMassModal] = useState(false);
  const [massError, setMassError] = useState(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [rsvpResult, mgmtResult] = await Promise.all([
        fetchData(),
        fetchManagementData()
      ]);
      setData(rsvpResult);
      setManagementData(mgmtResult);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAll = async (type) => {
    if (type !== 'internacional') {
      setMassError('Apenas vouchers internacionais estão disponíveis no momento.');
      return;
    }

    setIsGeneratingMass(true);
    setMassError(null);
    setMassProgress({ current: 0, total: data?.participants?.length || 0 });

    try {
      const zip = new JSZip();

      const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/13p9NAcDBGJvMzJSNx0r4D33BkF2ycbHcPoDpYf9UZhU/export?format=csv&gid=1549519253';
      const csvResponse = await fetch(SHEET_CSV_URL);
      const csvText = await csvResponse.text();
      const parsed = Papa.parse(csvText, { header: false, skipEmptyLines: true });
      const csvData = parsed.data;

      let generatedCount = 0;
      const participantsToProcess = data?.participants || [];

      for (let i = 0; i < participantsToProcess.length; i++) {
        const p = participantsToProcess[i];
        setMassProgress({ current: i + 1, total: participantsToProcess.length });

        try {
          const { pdfBytes } = await generateInternationalVoucherBytes({
            nome: p.name,
            passaporte: p.passport || 'Pendente',
            cpf: p.cpf
          }, csvData);

          if (pdfBytes) {
            // Nome do arquivo limpo sem caracteres especiais
            const safeName = p.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9 ]/g, "").replace(/\s+/g, '_');
            zip.file(`Voucher_${safeName}.pdf`, pdfBytes);
            generatedCount++;
          }
        } catch (err) {
          console.warn(`Erro ao gerar para ${p.name}:`, err);
        }
      }

      if (generatedCount === 0) {
        throw new Error('Nenhum voucher válido foi gerado. Verifique os CPFs e dados da planilha.');
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
      link.download = `Vouchers_Britania_${type.toUpperCase()}_${dateStr}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setShowMassModal(false);
    } catch (err) {
      setMassError(err.message || 'Erro deconhecido ao gerar lote.');
    } finally {
      setIsGeneratingMass(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('britania_rsvp_auth');
    window.location.reload();
  };

  useEffect(() => {
    loadAllData();
  }, []);

  if (loading && !managementData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-[#f37021] animate-spin mx-auto mb-4" />
          <p className="text-slate-500 font-medium italic">Sincronizando com Google Sheets...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthGate>
      {currentView === 'portal' ? (
        <Portal onSelect={setCurrentView} onLogout={handleLogout} />
      ) : currentView === 'management' ? (
        <ManagementSystem
          data={managementData}
          onBack={() => setCurrentView('portal')}
          onRefresh={loadAllData}
        />
      ) : currentView === 'repository' ? (
        <DocumentRepository onBack={() => setCurrentView('portal')} />
      ) : (
        <div className="min-h-screen bg-slate-50">
          <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
              <div className="flex items-center gap-6">
                <button onClick={() => setCurrentView('portal')} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <div className="flex items-center gap-4">
                  <img src="logo.png" alt="Mais Corporativo Logo" className="h-10 w-auto" />
                  <div className="h-8 w-px bg-slate-200"></div>
                  <div>
                    <h1 className="text-xl font-black text-slate-900 leading-none mb-1">RSVP Manager</h1>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Britânia Mallorca 2026</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setShowMassModal(true)} className="px-4 py-2 bg-[#f37021] hover:bg-orange-600 rounded-xl transition-all text-white flex items-center gap-2 text-[10px] font-black uppercase tracking-widest shadow-sm">
                  <FileDown className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Gerar Vouchers em Massa</span>
                </button>
                <div className="w-px h-8 bg-slate-200"></div>
                <button onClick={loadAllData} className="px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all text-slate-600 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest border border-slate-200/50">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sincronizar</span>
                </button>
                <div className="w-px h-8 bg-slate-200"></div>
                <button onClick={handleLogout} className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-xl transition-all">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </header>

          <main className="max-w-7xl mx-auto px-6 py-8">
            <div className="flex items-center gap-2 mb-8 text-slate-400">
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-sm font-semibold uppercase tracking-widest">Dashboard de Operações RSVP</span>
            </div>

            <Overview
              summary={data.summary}
              locations={data.locations}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
              tourFilter={tourFilter}
              onTourFilterChange={setTourFilter}
              allergyFilter={allergyFilter}
              onAllergyFilterChange={setAllergyFilter}
              onCitySelect={setSelectedCity}
              colorFilter={colorFilter}
              onColorFilterChange={setColorFilter}
            />

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              <div className="xl:col-span-2">
                <ParticipantSearch
                  participants={data.participants}
                  selectedCity={selectedCity}
                  typeFilter={typeFilter}
                  tourFilter={tourFilter}
                  allergyFilter={allergyFilter}
                  colorFilter={colorFilter}
                  onCityClear={() => setSelectedCity(null)}
                  onTypeClear={() => setTypeFilter('all')}
                  onTourClear={() => setTourFilter('all')}
                  onAllergyClear={() => setAllergyFilter('all')}
                  onColorClear={() => setColorFilter('all')}
                />
              </div>
              <div className="xl:col-span-1">
                <ParticipantsMap
                  locations={data.locations}
                  selectedLocation={null} // Keep as global view
                />
                <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-2xl text-white shadow-xl mt-6">
                  <h4 className="text-xl font-bold mb-2">Resumo Operacional</h4>
                  <p className="text-blue-100 text-sm mb-6 leading-relaxed">
                    Dados em tempo real das fontes Mais Corporativo. Utilize a busca ao lado para detalhes individuais.
                  </p>
                  <div className="space-y-4">
                    <div className="flex justify-between items-end border-b border-white/10 pb-2">
                      <span className="text-blue-200 text-sm">Titulares</span>
                      <span className="text-2xl font-bold">{data.participants.filter(p => p.type === 'Titular').length}</span>
                    </div>
                    <div className="flex justify-between items-end border-b border-white/10 pb-2">
                      <span className="text-blue-200 text-sm">Acompanhantes</span>
                      <span className="text-2xl font-bold">{data.participants.filter(p => p.type === 'Acompanhante').length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>

          {showMassModal && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[1000] flex items-center justify-center p-4 selection:bg-[#f37021]/30">
              <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl relative">
                {!isGeneratingMass && (
                  <button onClick={() => setShowMassModal(false)} className="absolute right-6 top-6 p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                )}

                <div className="mb-6 text-center">
                  <div className="w-12 h-12 bg-orange-100 text-[#f37021] rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <FileDown className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-black text-slate-900 mb-1">Gerar em Lote (Zip)</h2>
                  <p className="text-slate-500 text-sm">Selecione o tipo de voucher que deseja emitir em massa para todos os participantes.</p>
                </div>

                {isGeneratingMass ? (
                  <div className="space-y-4 py-4">
                    <div className="flex items-center justify-between text-sm font-bold text-slate-600 mb-1">
                      <span>Processando Vouchers...</span>
                      <span>{massProgress.current} / {massProgress.total}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200/50">
                      <div
                        className="h-full bg-gradient-to-r from-[#f37021] to-orange-400 transition-all duration-300 rounded-full"
                        style={{ width: `${(massProgress.current / massProgress.total) * 100}%` }}
                      ></div>
                    </div>
                    <p className="text-slate-400 text-center text-xs italic">Aguarde, isso pode levar alguns segundos.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {massError && (
                      <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs font-bold border border-red-100 flex items-center gap-2 mb-2">
                        <X className="w-4 h-4 shrink-0" />
                        <span>{massError}</span>
                      </div>
                    )}

                    <button
                      onClick={() => handleGenerateAll('internacional')}
                      className="w-full bg-[#f37021] hover:bg-orange-600 text-white p-4 rounded-xl font-bold flex items-center justify-between group transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <Globe className="w-5 h-5" />
                        <div className="text-left">
                          <span className="block font-black text-sm uppercase">Internacional</span>
                          <span className="text-[10px] opacity-80 font-medium">Destino Mallorca/Espanha</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button
                      disabled
                      className="w-full bg-slate-100 text-slate-400 p-4 rounded-xl font-bold flex items-center justify-between border border-slate-200 opacity-60 cursor-not-allowed"
                    >
                      <div className="flex items-center gap-3">
                        <Plane className="w-5 h-5" />
                        <div className="text-left">
                          <span className="block font-black text-sm uppercase">Nacional</span>
                          <span className="text-[10px] font-medium">Em Breve / Em Desenvolvimento</span>
                        </div>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </AuthGate>
  );
}

export default App;
