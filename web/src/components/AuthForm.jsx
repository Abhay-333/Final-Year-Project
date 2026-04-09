import { useState } from "react";
import { useForm } from "react-hook-form";

function AuthForm({ fields, submitLabel, onSubmit }) {
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register, handleSubmit } = useForm();

  async function submitForm(values) {
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      await onSubmit(values);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(submitForm)} className="space-y-4">
      {fields.map((field) => (
        <label key={field.name} className="block">
          <span className="mb-2 block text-sm text-zinc-300">{field.label}</span>
          <input
            {...register(field.name, field.rules)}
            type={field.type}
            placeholder={field.placeholder}
            className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
          />
        </label>
      ))}

      {errorMessage ? (
        <p className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-2xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Please wait..." : submitLabel}
      </button>
    </form>
  );
}

export default AuthForm;
