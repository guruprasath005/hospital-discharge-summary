import { createContext, useContext, useState } from 'react'

export const STEPS = [
  { id: 1, label: 'Patient & Admission' },
  { id: 2, label: 'Diagnosis' },
  { id: 3, label: 'Clinical History' },
  { id: 4, label: 'Clinical Examination' },
  { id: 5, label: 'Investigations' },
  { id: 6, label: 'Clinical Course' },
  { id: 7, label: 'Medications' },
  { id: 8, label: 'Discharge Status' },
  { id: 9, label: 'Discharge Instructions' },
  { id: 10, label: 'Infection Control' },
  { id: 11, label: 'Quality & Safety' },
  { id: 12, label: 'Authorisation' },
  { id: 13, label: 'Admin & Records' },
]

const FormContext = createContext(null)

export function FormProvider({ children }) {
  const [step, setStep] = useState(1)
  const [patientId, setPatientId] = useState(null)
  const [admissionId, setAdmissionId] = useState(null)

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length))
  const prev = () => setStep((s) => Math.max(s - 1, 1))
  const goTo = (n) => setStep(n)

  return (
    <FormContext.Provider
      value={{
        step,
        next,
        prev,
        goTo,
        patientId,
        setPatientId,
        admissionId,
        setAdmissionId,
        steps: STEPS,
      }}
    >
      {children}
    </FormContext.Provider>
  )
}

export const useFormCtx = () => useContext(FormContext)
