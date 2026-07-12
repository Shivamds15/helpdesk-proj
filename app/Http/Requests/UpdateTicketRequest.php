<?php

namespace App\Http\Requests;

use App\Enums\TicketCategory;
use App\Enums\TicketStatus;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTicketRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'status' => ['sometimes', Rule::enum(TicketStatus::class)],
            'category' => ['sometimes', 'nullable', Rule::enum(TicketCategory::class)],
            'assigned_to_id' => ['sometimes', 'nullable', Rule::exists('users', 'id')->whereNull('deleted_at')],
        ];
    }
}
