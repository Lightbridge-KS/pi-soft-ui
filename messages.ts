// The texts people read: the picker's names, its levels, what an empty or a searched list says.

import { softComposer } from "./plugin.ts";

export const messages = softComposer.messages({
	en: {
		model: "Model",
		thinking: "Thinking",
		thinkingLevel: "Thinking level",
		modelAndThinking: "Model and thinking level",
		pill: (model: string, level: string) => `Model: ${model}, thinking: ${level}`,
		pillModel: (model: string) => `Model: ${model}`,
		chooseModel: "Choose model",
		selectModel: "Select model",
		searchModels: "Search models",
		models: "Models",
		noModel: "No model",
		noneFound: "No models found",
		noModelsHere: "No models here yet.",
		addProvider: "Add a model provider",
		notAvailable: "not available",
		pickedModel: (model: string) => `Model: ${model}`,
		off: "Off",
		minimal: "Minimal",
		low: "Low",
		medium: "Medium",
		high: "High",
		xhigh: "Extra high",
		max: "Max",
	},
});
