<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ProjectRequest;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Illuminate\View\View;

class ProjectController extends Controller
{
    /**
     * Liste tous les projets dans le tableau de bord.
     */
    public function index(): View
    {
        $projects = Project::with('translations')
            ->ordered()
            ->get();

        return view('admin.projects.index', compact('projects'));
    }

    /**
     * Affiche le formulaire de création d'un projet.
     */
    public function create(): View
    {
        return view('admin.projects.create');
    }

    /**
     * Enregistre un nouveau projet en base de données.
     */
    public function store(ProjectRequest $request): RedirectResponse
    {
        // Génère le slug à partir du titre français
        $slug = Str::slug($request->input('translations.fr.title'));

        // Si le slug existe déjà, on lui ajoute un identifiant unique
        if (Project::where('slug', $slug)->exists()) {
            $slug .= '-' . Str::random(5);
        }

        // Gestion de l'image uploadée
        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('projects', 'public');
        }

        // Création du projet
        $project = Project::create([
            'slug'         => $slug,
            'image'        => $imagePath,
            'github_url'   => $request->input('github_url'),
            'demo_url'     => $request->input('demo_url'),
            'technologies' => $this->parseTechnologies($request->input('technologies')),
            'is_featured'  => $request->boolean('is_featured'),
            'is_published' => $request->boolean('is_published'),
            'order'        => $request->input('order', 0),
        ]);

        // Enregistrement des traductions (fr + en)
        foreach (['fr', 'en'] as $locale) {
            $project->translations()->create([
                'locale'            => $locale,
                'title'             => $request->input("translations.{$locale}.title"),
                'short_description' => $request->input("translations.{$locale}.short_description"),
                'description'       => $request->input("translations.{$locale}.description"),
            ]);
        }

        return redirect()
            ->route('admin.projects.index')
            ->with('success', __('admin.project_created'));
    }

    /**
     * Affiche le formulaire d'édition d'un projet.
     */
    public function edit(Project $project): View
    {
        $project->load('translations');

        return view('admin.projects.edit', compact('project'));
    }

    /**
     * Met à jour un projet existant.
     */
    public function update(ProjectRequest $request, Project $project): RedirectResponse
    {
        // Gestion de l'image uploadée
        if ($request->hasFile('image')) {
            if ($project->image) {
                \Storage::disk('public')->delete($project->image);
            }
            $project->image = $request->file('image')->store('projects', 'public');
        }

        $project->update([
            'image'        => $project->image,
            'github_url'   => $request->input('github_url'),
            'demo_url'     => $request->input('demo_url'),
            'technologies' => $this->parseTechnologies($request->input('technologies')),
            'is_featured'  => $request->boolean('is_featured'),
            'is_published' => $request->boolean('is_published'),
            'order'        => $request->input('order', 0),
        ]);

        // Mise à jour des traductions (fr + en)
        foreach (['fr', 'en'] as $locale) {
            $project->translations()->updateOrCreate(
                ['locale' => $locale],
                [
                    'title'             => $request->input("translations.{$locale}.title"),
                    'short_description' => $request->input("translations.{$locale}.short_description"),
                    'description'       => $request->input("translations.{$locale}.description"),
                ]
            );
        }

        return redirect()
            ->route('admin.projects.index')
            ->with('success', __('admin.project_updated'));
    }

    /**
     * Supprime un projet et son image associée.
     */
    public function destroy(Project $project): RedirectResponse
    {
        if ($project->image) {
            \Storage::disk('public')->delete($project->image);
        }

        $project->delete(); // Les traductions sont supprimées automatiquement (cascadeOnDelete)

        return redirect()
            ->route('admin.projects.index')
            ->with('success', __('admin.project_deleted'));
    }

    /**
     * Convertit une chaîne de technologies séparées par des virgules en tableau.
     * Exemple : "Laravel, Vue.js, MySQL" → ["Laravel", "Vue.js", "MySQL"]
     */
    private function parseTechnologies(?string $technologies): array
    {
        if (empty($technologies)) {
            return [];
        }

        return array_values(
            array_filter(
                array_map('trim', explode(',', $technologies))
            )
        );
    }
}
