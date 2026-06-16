<?php

namespace App\Http\Controllers;

use App\Models\Project;

class ProjectController extends Controller
{
    /**
     * Page listant tous les projets publiés.
     */
    public function index()
    {
        $projects = Project::with('translations')
            ->published()
            ->ordered()
            ->get();

        return view('projects.index', compact('projects'));
    }

    /**
     * Page détaillée d'un projet.
     */
    public function show(string $slug)
    {
        $project = Project::with('translations')
            ->published()
            ->where('slug', $slug)
            ->firstOrFail();

        return view('projects.show', compact('project'));
    }
}
