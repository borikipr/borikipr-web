import { AdminStepper } from "@/components/admin/AdminDesign";

const STEPS = ["Documento", "Destinatarios", "Campos", "Revisar", "Enviar"] as const;

export default function SignatureStepProgress({ current }: { current: number }) {
  const currentStep = STEPS[current - 1];
  return (
    <div className="signature-workflow-progress">
      <div className="md:hidden">
        <p className="text-sm font-semibold">Paso {current} de {STEPS.length}: {currentStep}</p>
        <progress aria-label="Progreso de preparación" className="mt-2 h-2 w-full" value={current} max={STEPS.length} />
      </div>
      <div className="hidden md:block" data-testid="signature-step-progress">
        <AdminStepper
          label="Progreso de preparación"
          current={currentStep}
          steps={STEPS.map((label, index) => ({
            id: label, label, state: index + 1 < current ? "complete" : "pending",
          }))}
        />
      </div>
    </div>
  );
}
