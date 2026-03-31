import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { FormProvider, useFormCtx } from '../context/FormContext'
import StepNav from '../components/ui/StepNav'

import Step01 from '../components/steps/Step01_PatientAdmission'
import Step02 from '../components/steps/Step02_Diagnosis'
import Step03 from '../components/steps/Step03_ClinicalHistory'
import Step04 from '../components/steps/Step04_ClinicalExamination'
import Step05 from '../components/steps/Step05_Investigations'
import Step06 from '../components/steps/Step06_ClinicalCourse'
import Step07 from '../components/steps/Step07_Medications'
import Step08 from '../components/steps/Step08_DischargeStatus'
import Step09 from '../components/steps/Step09_DischargeInstructions'
import Step10 from '../components/steps/Step10_InfectionControl'
import Step11 from '../components/steps/Step11_QualitySafety'
import Step12 from '../components/steps/Step12_Authorisation'
import Step13 from '../components/steps/Step13_AdminRecords'

const STEP_COMPONENTS = [
  Step01, Step02, Step03, Step04, Step05, Step06, Step07,
  Step08, Step09, Step10, Step11, Step12, Step13,
]

function FormInner() {
  const { admissionId: urlId } = useParams()
  const navigate = useNavigate()
  const { step, setAdmissionId, admissionId, steps } = useFormCtx()

  useEffect(() => {
    if (urlId && urlId !== 'new') {
      setAdmissionId(urlId)
    } else {
      setAdmissionId(null)
    }
  }, [urlId, setAdmissionId])

  const StepComponent = STEP_COMPONENTS[step - 1]
  const currentStep = steps[step - 1]

  return (
    <div className="flex min-h-screen bg-gray-50">
      <StepNav />

      <main className="flex-1 overflow-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft size={14} /> Dashboard
            </button>
            <span className="text-gray-300">|</span>
            <div>
              <h1 className="text-base font-semibold text-gray-900">
                {urlId === 'new' ? 'New Discharge Summary' : 'Edit Discharge Summary'}
              </h1>
              <p className="text-xs text-gray-400">
                Same data for every admission — PDF layout is chosen when you download.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {admissionId && (
              <span className="text-xs text-gray-400 font-mono bg-gray-100 px-2 py-1 rounded">
                ID: {admissionId.slice(0, 8)}…
              </span>
            )}
            <div className="text-xs text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full">
              Step {step} / {steps.length} — <span className="font-medium text-gray-700">{currentStep?.label}</span>
            </div>
          </div>
        </div>

        <div className="h-1 bg-gray-100">
          <div
            className="h-1 bg-blue-500 transition-all duration-300"
            style={{ width: `${(step / steps.length) * 100}%` }}
          />
        </div>

        <div className="px-8 py-6 max-w-5xl">
          <h2 className="text-lg font-semibold text-gray-800 mb-1">
            {step}. {currentStep?.label}
          </h2>
          <p className="text-xs text-gray-400 mb-5">Section {step} of {steps.length}</p>
          {StepComponent && <StepComponent />}
        </div>
      </main>
    </div>
  )
}

export default function FormPage() {
  return (
    <FormProvider>
      <FormInner />
    </FormProvider>
  )
}
