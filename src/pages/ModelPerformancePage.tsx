import React from 'react';
import { AlertTriangle, FileSpreadsheet, Cpu } from 'lucide-react';
import type { ModelStatusResponse } from '../types/hazard';
import { TrendChart } from '../components/TrendChart';
import { StatusBadge } from '../components/StatusBadge';

interface ModelPerformancePageProps {
  modelStatus: ModelStatusResponse | null;
}

export const ModelPerformancePage: React.FC<ModelPerformancePageProps> = ({ modelStatus }) => {
  const models = modelStatus?.flood.recordedEvaluation ?? [];

  const chartData = models.map((m) => ({
    model: m.model,
    accuracy: m.accuracy,
    f1Score: m.f1Score,
    rocAuc: m.rocAuc,
  }));

  return (
    <div className="space-y-6">
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-semibold text-slate-100">
              Machine Learning Model Performance &amp; Audit
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Evaluation record for the Flood Prediction experiment (`flood_risk_dataset_india.csv` &amp; `flood_xgboost_model.pkl`).
            </p>
          </div>
          <StatusBadge
            tone="experimental"
            label="Previously Obtained Results (Not Computed Live)"
          />
        </div>

        <div className="p-3.5 rounded-md bg-amber-950/30 border border-amber-800/50 flex items-start gap-3 text-xs text-amber-200/90">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-amber-300">
              Critical Finding: Near-Random Discrimination (ROC-AUC 51.71%)
            </div>
            <p className="leading-relaxed">
              Across all five trained classifiers, ROC-AUC scores remain between <strong>49.85% and 51.71%</strong> (where 50.0% equals random guessing). This indicates that the current dataset features do not strongly separate the <span className="font-mono">Flood Occurred</span> target in the tested split. Retraining, feature engineering, class-balance inspection, and dataset provenance validation are required before using this model for any risk scoring.
            </p>
          </div>
        </div>
      </section>

      {/* Comparison Table & Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              Recorded Baseline Benchmark Comparison
            </h3>
            <span className="text-[11px] text-slate-400">Source: User-supplied offline evaluation</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="text-left py-2.5 font-medium">Model</th>
                  <th className="text-right py-2.5 font-medium">Accuracy</th>
                  <th className="text-right py-2.5 font-medium">Precision</th>
                  <th className="text-right py-2.5 font-medium">Recall</th>
                  <th className="text-right py-2.5 font-medium">F1-Score</th>
                  <th className="text-right py-2.5 font-medium">ROC-AUC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {models.map((row) => (
                  <tr
                    key={row.model}
                    className={row.model === 'XGBoost' ? 'bg-cyan-500/5 text-slate-100' : 'text-slate-300'}
                  >
                    <td className="py-2.5 font-sans font-medium">
                      {row.model}
                      {row.model === 'XGBoost' ? (
                        <span className="ml-2 text-[10px] text-amber-300 font-mono">(Saved .pkl)</span>
                      ) : null}
                    </td>
                    <td className="py-2.5 text-right">{row.accuracy.toFixed(2)}%</td>
                    <td className="py-2.5 text-right text-slate-500">N/A*</td>
                    <td className="py-2.5 text-right text-slate-500">N/A*</td>
                    <td className="py-2.5 text-right">{row.f1Score.toFixed(2)}%</td>
                    <td className="py-2.5 text-right text-amber-300 font-semibold">
                      {row.rocAuc.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">
            * Precision, Recall, Confusion Matrix, and Feature Importances are not fabricated because the raw test predictions and `.pkl` artifact have not been uploaded for live inspection.
          </p>
        </div>

        <div className="xl:col-span-6">
          <TrendChart
            title="Baseline Classifier Metrics Comparison (%)"
            subtitle="Previously Recorded Offline Evaluation"
            data={chartData}
            xKey="model"
            variant="bar"
            height={300}
            leftUnit="%"
            series={[
              { dataKey: 'accuracy', name: 'Accuracy', color: '#3B82F6', unit: '%' },
              { dataKey: 'f1Score', name: 'F1-Score', color: '#06B6D4', unit: '%' },
              { dataKey: 'rocAuc', name: 'ROC-AUC', color: '#F59E0B', unit: '%' },
            ]}
          />
        </div>
      </section>

      {/* Dataset Profile, Confusion Matrix / Feature Importance Status & Limitations */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-slate-100 font-display font-semibold text-sm">
            <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
            <span>Dataset &amp; Artifact Metadata</span>
          </div>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between gap-2 py-1 border-b border-slate-800/60">
              <dt className="text-slate-400">Dataset File</dt>
              <dd className="font-mono text-slate-200">flood_risk_dataset_india.csv</dd>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-slate-800/60">
              <dt className="text-slate-400">Dimensions</dt>
              <dd className="font-mono text-slate-200">~10,000 rows × 14 cols</dd>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-slate-800/60">
              <dt className="text-slate-400">Target Column</dt>
              <dd className="font-mono text-slate-200">Flood Occurred</dd>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-slate-800/60">
              <dt className="text-slate-400">Target Distribution</dt>
              <dd className="text-slate-400">Pending CSV inspection</dd>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <dt className="text-slate-400">Saved Pipeline</dt>
              <dd className="font-mono text-slate-200">
                {modelStatus?.flood.artifactDetectedOnDisk ? 'Detected on disk' : 'Not uploaded'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-slate-100 font-display font-semibold text-sm">
            <Cpu className="w-4 h-4 text-amber-400" />
            <span>Confusion Matrix &amp; Feature Importance</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Confusion matrix cells (TP, FP, TN, FN) and SHAP / XGBoost gain feature importances require loading{' '}
            <span className="font-mono">flood_xgboost_model.pkl</span> against the validation split of{' '}
            <span className="font-mono">flood_risk_dataset_india.csv</span>.
          </p>
          <div className="p-3 rounded bg-slate-900/90 border border-dashed border-slate-700 text-xs text-slate-400 text-center">
            Awaiting Python ML artifact &amp; validation split inspection
          </div>
        </div>

        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-100 font-display">
            Diagnostic Investigation Checklist
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
            <li>Verify whether the Kaggle CSV rows are synthetically sampled with weak feature-label correlation.</li>
            <li>Inspect encoding of categorical fields (`Land Cover`, `Soil Type`) inside the saved pipeline.</li>
            <li>Introduce multi-day antecedent rainfall and basin catchment runoff lags rather than instantaneous values.</li>
            <li>Evaluate stratified k-fold Precision-Recall AUC alongside ROC-AUC.</li>
          </ul>
        </div>
      </section>

      {/* Multi-Hazard Model Readiness Table */}
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-100 font-display">
          Multi-Hazard Model Integration Registry
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="text-left py-2 font-medium">Hazard Module</th>
                <th className="text-left py-2 font-medium">Current Status</th>
                <th className="text-left py-2 font-medium">Technical Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              <tr>
                <td className="py-2.5 font-medium text-slate-200">Flood</td>
                <td className="py-2.5">
                  <StatusBadge tone="experimental" label="Interface Ready · Artifact Not Connected" />
                </td>
                <td className="py-2.5 text-slate-400">
                  Optional external Python FastAPI service (`PYTHON_ML_SERVICE_URL`) serving `flood_xgboost_model.pkl` with all 13 validated inputs. Disabled cleanly when unset.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-200">Landslide</td>
                <td className="py-2.5">
                  <StatusBadge tone="unavailable" label="Model Not Connected" />
                </td>
                <td className="py-2.5 text-slate-400">{modelStatus?.landslide.notes}</td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-200">Cyclone</td>
                <td className="py-2.5">
                  <StatusBadge tone="unavailable" label="Predictive Model Pending" />
                </td>
                <td className="py-2.5 text-slate-400">{modelStatus?.cyclone.notes}</td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-200">Earthquake</td>
                <td className="py-2.5">
                  <StatusBadge tone="live" label="Catalog Monitoring Only" />
                </td>
                <td className="py-2.5 text-slate-400">{modelStatus?.earthquake.notes}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
