<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->genres)) {
            $this->merge([
                'genres' => array_values(array_filter(array_map('trim', explode(',', $this->genres)))),
            ]);
        }
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('PATCH') || $this->isMethod('PUT');
        $presence = $isUpdate ? 'sometimes' : 'required';

        return [
            'title' => [
                $presence,
                'string',
                'max:255',
                Rule::unique('media', 'title')->ignore($this->route('media')),
            ],
            'type' => [$presence, 'in:anime,movie'],
            'genres' => [$presence, 'array', 'min:1'],
            'genres.*' => ['string', 'max:50'],
            'year' => [$presence, 'integer', 'min:1900', 'max:2100'],
            'score' => ['nullable', 'numeric', 'min:0', 'max:10'],
            'episodes' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', 'string', 'max:100'],
            'duration_minutes' => ['nullable', 'integer', 'min:1'],
            'is_available' => ['sometimes', 'boolean'],
            'file_path' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi',
            'title.unique' => 'Judul media sudah terdaftar',
            'type.required' => 'Jenis media wajib diisi',
            'type.in' => 'Jenis media harus anime atau movie',
            'genres.required' => 'Genre media wajib diisi',
            'genres.array' => 'Genre harus berupa daftar array',
            'genres.min' => 'Minimal harus ada satu genre',
            'year.required' => 'Tahun rilis wajib diisi',
            'year.integer' => 'Tahun rilis harus berupa angka',
            'score.numeric' => 'Skor harus berupa angka',
            'score.min' => 'Skor minimal 0',
            'score.max' => 'Skor maksimal 10',
            'file_path.file' => 'Cover harus berupa file yang valid',
            'file_path.mimes' => 'Format file harus jpg, jpeg, png, atau webp',
            'file_path.max' => 'Ukuran file maksimal 2MB',
        ];
    }
}
